import { radarService } from "./radarService";

interface CourtInfo {
  courtName: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  jurisdiction: string;
  courtType:
    | "district"
    | "county"
    | "municipal"
    | "justice"
    | "appeals"
    | "supreme"
    | "federal";
  phone?: string;
  website?: string;
}

interface CaseNumberInfo {
  caseNumber: string;
  courtId?: string;
  courtName?: string;
  jurisdiction?: string;
  caseType?: string;
  filingYear?: number;
}

class CourtService {
  private courtCache = new Map<string, CourtInfo>();
  private caseNumberPatterns = [
    // Common case number patterns
    {
      pattern: /^(\d{2})-CV-(\d+)/i,
      type: "civil",
      description: "District Court Civil",
    },
    {
      pattern: /^(\d{2})-CR-(\d+)/i,
      type: "criminal",
      description: "District Court Criminal",
    },
    {
      pattern: /^CV-(\d{4})-(\d+)/i,
      type: "civil",
      description: "County Court Civil",
    },
    {
      pattern: /^FC-(\d{4})-(\d+)/i,
      type: "family",
      description: "Family Court",
    },
    {
      pattern: /^PR-(\d{4})-(\d+)/i,
      type: "probate",
      description: "Probate Court",
    },
    {
      pattern: /^JP-(\d{4})-(\d+)/i,
      type: "justice",
      description: "Justice of the Peace",
    },
    {
      pattern: /^MUN-(\d{4})-(\d+)/i,
      type: "municipal",
      description: "Municipal Court",
    },
    {
      pattern: /^(\d+)-(\d{4})/i,
      type: "general",
      description: "General Case Number",
    },
  ];

  /**
   * Parse case number to extract court and case information
   */
  parseCaseNumber(caseNumber: string): CaseNumberInfo {
    const cleanCaseNumber = caseNumber.trim().toUpperCase();

    for (const pattern of this.caseNumberPatterns) {
      const match = cleanCaseNumber.match(pattern.pattern);
      if (match) {
        const year = this.extractYear(match);
        return {
          caseNumber: cleanCaseNumber,
          caseType: pattern.type,
          filingYear: year,
          jurisdiction: this.determineJurisdiction(
            pattern.type,
            cleanCaseNumber,
          ),
        };
      }
    }

    return {
      caseNumber: cleanCaseNumber,
      caseType: "unknown",
    };
  }

  /**
   * Get court information based on case number and location
   */
  async getCourtFromCaseNumber(
    caseNumber: string,
    location?: { city?: string; state?: string; county?: string },
  ): Promise<CourtInfo | null> {
    try {
      const caseInfo = this.parseCaseNumber(caseNumber);

      // Try cache first
      const cacheKey = `${caseNumber}-${location?.county || "unknown"}`;
      if (this.courtCache.has(cacheKey)) {
        return this.courtCache.get(cacheKey)!;
      }

      // Search for courts based on case type and location
      const courtInfo = await this.searchCourts(caseInfo, location);

      if (courtInfo) {
        this.courtCache.set(cacheKey, courtInfo);
      }

      return courtInfo;
    } catch (error) {
      console.error("Error getting court from case number:", error);
      return null;
    }
  }

  /**
   * Search for courts using Radar.io and local database
   */
  private async searchCourts(
    caseInfo: CaseNumberInfo,
    location?: { city?: string; state?: string; county?: string },
  ): Promise<CourtInfo | null> {
    try {
      // First check local court database
      const localCourt = await this.searchLocalCourts(caseInfo, location);
      if (localCourt) {
        return localCourt;
      }

      // If no local match, use Radar to search for courts
      if (location?.city && location?.state) {
        const searchQuery = this.buildCourtSearchQuery(caseInfo, location);
        const radarResults = await radarService.autocomplete(searchQuery);

        if (radarResults && radarResults.length > 0) {
          // Get place details for the first result
          const placeDetails = await radarService.getPlaceDetails(
            radarResults[0].place_id,
          );
          if (placeDetails) {
            return this.convertRadarResultToCourt(placeDetails, caseInfo);
          }
        }
      }

      return null;
    } catch (error) {
      console.error("Error searching courts:", error);
      return null;
    }
  }

  /**
   * Search local court database
   */
  private async searchLocalCourts(
    caseInfo: CaseNumberInfo,
    location?: { city?: string; state?: string; county?: string },
  ): Promise<CourtInfo | null> {
    try {
      const response = await fetch("/api/courts");
      if (!response.ok) return null;

      const data = await response.json();
      const courts = data.courts || [];

      // Filter courts based on case type and location
      const matchingCourts = courts.filter((court: any) => {
        // Check location match
        const locationMatch =
          !location ||
          ((!location.city ||
            court.city.toLowerCase().includes(location.city.toLowerCase())) &&
            (!location.state ||
              court.state.toLowerCase() === location.state.toLowerCase()) &&
            (!location.county ||
              court.county
                .toLowerCase()
                .includes(location.county.toLowerCase())));

        // Check court type match
        const typeMatch = this.isCourtTypeMatch(
          court,
          caseInfo.caseType || "unknown",
        );

        return locationMatch && typeMatch;
      });

      if (matchingCourts.length > 0) {
        const court = matchingCourts[0];
        return {
          courtName: court.courtName,
          address: court.address,
          city: court.city,
          state: court.state,
          zipCode: court.zipCode,
          county: court.county,
          jurisdiction: caseInfo.jurisdiction || "local",
          courtType: this.inferCourtType(court.courtName),
          phone: court.phone,
          website: court.website,
        };
      }

      return null;
    } catch (error) {
      console.error("Error searching local courts:", error);
      return null;
    }
  }

  /**
   * Build search query for Radar.io
   */
  private buildCourtSearchQuery(
    caseInfo: CaseNumberInfo,
    location: any,
  ): string {
    const courtTypeMap = {
      civil: "civil court",
      criminal: "criminal court",
      family: "family court",
      probate: "probate court",
      justice: "justice court",
      municipal: "municipal court",
    };

    const courtType =
      courtTypeMap[caseInfo.caseType as keyof typeof courtTypeMap] || "court";

    if (location.county) {
      return `${location.county} county ${courtType}`;
    } else {
      return `${courtType} ${location.city}`;
    }
  }

  /**
   * Convert Radar.io result to court info
   */
  private convertRadarResultToCourt(
    radarResult: any,
    caseInfo: CaseNumberInfo,
  ): CourtInfo {
    // Extract city, state, zipCode from address_components
    const getComponent = (types: string[]) => {
      return radarResult.address_components?.find((comp: any) =>
        types.some((type) => comp.types.includes(type)),
      );
    };

    const cityComp = getComponent(["locality", "administrative_area_level_3"]);
    const stateComp = getComponent(["administrative_area_level_1"]);
    const zipComp = getComponent(["postal_code"]);
    const countyComp = getComponent(["administrative_area_level_2"]);

    return {
      courtName: radarResult.name || "Court",
      address: radarResult.formatted_address,
      city: cityComp?.long_name || "",
      state: stateComp?.short_name || "",
      zipCode: zipComp?.long_name || "",
      county: countyComp?.long_name || "",
      coordinates: radarResult.geometry?.location
        ? {
            lat: radarResult.geometry.location.lat,
            lng: radarResult.geometry.location.lng,
          }
        : undefined,
      jurisdiction: caseInfo.jurisdiction || "local",
      courtType: this.inferCourtType(radarResult.name || "Court"),
    };
  }

  /**
   * Validate and geocode court address
   */
  async validateCourtAddress(address: string): Promise<CourtInfo | null> {
    try {
      const geocodeResults = await radarService.geocode(address);

      if (geocodeResults && geocodeResults.length > 0) {
        const result = geocodeResults[0].place;
        return this.convertRadarResultToCourt(result, { caseNumber: "" });
      }

      return null;
    } catch (error) {
      console.error("Error validating court address:", error);
      return null;
    }
  }

  /**
   * Get courts near a location
   */
  async getCourtsNearLocation(
    lat: number,
    lng: number,
    radiusKm: number = 50,
  ): Promise<CourtInfo[]> {
    try {
      // Use reverse geocode to get area info, then search for courts in that area
      const location = await radarService.reverseGeocode(lat, lng);
      if (!location) return [];

      const cityComp = location.address_components?.find((comp: any) =>
        comp.types.includes("locality"),
      );
      const stateComp = location.address_components?.find((comp: any) =>
        comp.types.includes("administrative_area_level_1"),
      );

      if (cityComp && stateComp) {
        const searchQuery = `court ${cityComp.long_name} ${stateComp.short_name}`;
        const searchResults = await radarService.autocomplete(searchQuery);

        const courts = [];
        for (const result of searchResults.slice(0, 5)) {
          const placeDetails = await radarService.getPlaceDetails(
            result.place_id,
          );
          if (placeDetails) {
            courts.push(
              this.convertRadarResultToCourt(placeDetails, { caseNumber: "" }),
            );
          }
        }
        return courts;
      }

      return [];
    } catch (error) {
      console.error("Error getting courts near location:", error);
      return [];
    }
  }

  /**
   * Auto-complete court names
   */
  async autoCompleteCourt(
    query: string,
    location?: { city?: string; state?: string },
  ): Promise<CourtInfo[]> {
    try {
      // Search local courts first
      const localResults = await this.searchLocalCourtsByName(query);

      // If we have location, also search with Radar
      if (location && localResults.length < 5) {
        const searchQuery =
          `${query} court ${location.city || ""} ${location.state || ""}`.trim();
        const radarResults = await radarService.autocomplete(searchQuery);

        const radarCourts = [];
        for (const result of radarResults.slice(0, 5)) {
          const placeDetails = await radarService.getPlaceDetails(
            result.place_id,
          );
          if (placeDetails) {
            radarCourts.push(
              this.convertRadarResultToCourt(placeDetails, { caseNumber: "" }),
            );
          }
        }

        return [...localResults, ...radarCourts].slice(0, 10);
      }

      return localResults;
    } catch (error) {
      console.error("Error auto-completing court names:", error);
      return [];
    }
  }

  /**
   * Search local courts by name
   */
  private async searchLocalCourtsByName(query: string): Promise<CourtInfo[]> {
    try {
      const response = await fetch("/api/courts");
      if (!response.ok) return [];

      const data = await response.json();
      const courts = data.courts || [];

      const matchingCourts = courts.filter(
        (court: any) =>
          court.courtName.toLowerCase().includes(query.toLowerCase()) ||
          court.city.toLowerCase().includes(query.toLowerCase()) ||
          court.county.toLowerCase().includes(query.toLowerCase()),
      );

      return matchingCourts.map((court: any) => ({
        courtName: court.courtName,
        address: court.address,
        city: court.city,
        state: court.state,
        zipCode: court.zipCode,
        county: court.county,
        jurisdiction: "local",
        courtType: this.inferCourtType(court.courtName),
      }));
    } catch (error) {
      console.error("Error searching local courts by name:", error);
      return [];
    }
  }

  // Helper methods
  private extractYear(match: RegExpMatchArray): number | undefined {
    for (const group of match.slice(1)) {
      if (group && group.length === 4 && /^\d{4}$/.test(group)) {
        const year = parseInt(group, 10);
        if (year >= 1900 && year <= new Date().getFullYear() + 5) {
          return year;
        }
      } else if (group && group.length === 2 && /^\d{2}$/.test(group)) {
        const twoDigitYear = parseInt(group, 10);
        const currentYear = new Date().getFullYear();
        const currentCentury = Math.floor(currentYear / 100) * 100;
        return currentCentury + twoDigitYear;
      }
    }
    return undefined;
  }

  private determineJurisdiction(caseType: string, caseNumber: string): string {
    if (caseNumber.includes("FC-") || caseNumber.includes("PR-")) {
      return "county";
    }
    if (caseNumber.includes("JP-") || caseNumber.includes("MUN-")) {
      return "local";
    }
    if (caseNumber.includes("CV-") || caseNumber.includes("CR-")) {
      return "district";
    }
    return "unknown";
  }

  private isCourtTypeMatch(court: any, caseType: string): boolean {
    const courtName = court.courtName.toLowerCase();

    switch (caseType) {
      case "family":
        return courtName.includes("family") || courtName.includes("domestic");
      case "probate":
        return courtName.includes("probate");
      case "justice":
        return courtName.includes("justice") || courtName.includes("jp");
      case "municipal":
        return courtName.includes("municipal") || courtName.includes("city");
      default:
        return true; // Default to matching any court
    }
  }

  private inferCourtType(courtName: string): CourtInfo["courtType"] {
    const name = courtName.toLowerCase();

    if (name.includes("supreme")) return "supreme";
    if (name.includes("appeals") || name.includes("appellate"))
      return "appeals";
    if (name.includes("federal") || name.includes("us district"))
      return "federal";
    if (name.includes("district")) return "district";
    if (name.includes("county")) return "county";
    if (name.includes("municipal") || name.includes("city")) return "municipal";
    if (name.includes("justice") || name.includes("jp")) return "justice";

    return "district"; // Default
  }
}

export const courtService = new CourtService();
export type { CourtInfo, CaseNumberInfo };
