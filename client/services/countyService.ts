export interface CountyData {
  county: string;
  state: string;
  stateAbbr: string;
  zipCodes: CountyZipCodeInfo[];
}

export interface CountyZipCodeInfo {
  zipCode: string;
  city: string;
  isPrimary?: boolean; // Primary city for the ZIP code
}

// Comprehensive Texas county data with ZIP codes
export const TEXAS_COUNTIES: CountyData[] = [
  {
    county: "Travis County",
    state: "Texas",
    stateAbbr: "TX",
    zipCodes: [
      { zipCode: "73301", city: "Austin" },
      { zipCode: "73344", city: "Austin" },
      { zipCode: "78701", city: "Austin", isPrimary: true },
      { zipCode: "78702", city: "Austin", isPrimary: true },
      { zipCode: "78703", city: "Austin", isPrimary: true },
      { zipCode: "78704", city: "Austin", isPrimary: true },
      { zipCode: "78705", city: "Austin", isPrimary: true },
      { zipCode: "78712", city: "Austin", isPrimary: true },
      { zipCode: "78717", city: "Austin" },
      { zipCode: "78719", city: "Austin" },
      { zipCode: "78721", city: "Austin", isPrimary: true },
      { zipCode: "78722", city: "Austin", isPrimary: true },
      { zipCode: "78723", city: "Austin", isPrimary: true },
      { zipCode: "78724", city: "Austin", isPrimary: true },
      { zipCode: "78725", city: "Austin", isPrimary: true },
      { zipCode: "78726", city: "Austin" },
      { zipCode: "78727", city: "Austin" },
      { zipCode: "78728", city: "Austin" },
      { zipCode: "78729", city: "Austin" },
      { zipCode: "78730", city: "Austin" },
      { zipCode: "78731", city: "Austin", isPrimary: true },
      { zipCode: "78732", city: "Austin" },
      { zipCode: "78733", city: "Austin" },
      { zipCode: "78734", city: "Austin" },
      { zipCode: "78735", city: "Austin" },
      { zipCode: "78736", city: "Austin" },
      { zipCode: "78737", city: "Austin" },
      { zipCode: "78738", city: "Austin" },
      { zipCode: "78739", city: "Austin" },
      { zipCode: "78741", city: "Austin", isPrimary: true },
      { zipCode: "78742", city: "Austin", isPrimary: true },
      { zipCode: "78744", city: "Austin", isPrimary: true },
      { zipCode: "78745", city: "Austin", isPrimary: true },
      { zipCode: "78746", city: "Austin" },
      { zipCode: "78747", city: "Austin" },
      { zipCode: "78748", city: "Austin", isPrimary: true },
      { zipCode: "78749", city: "Austin", isPrimary: true },
      { zipCode: "78750", city: "Austin" },
      { zipCode: "78751", city: "Austin", isPrimary: true },
      { zipCode: "78752", city: "Austin", isPrimary: true },
      { zipCode: "78753", city: "Austin" },
      { zipCode: "78754", city: "Austin" },
      { zipCode: "78756", city: "Austin", isPrimary: true },
      { zipCode: "78757", city: "Austin", isPrimary: true },
      { zipCode: "78758", city: "Austin" },
      { zipCode: "78759", city: "Austin" },
      { zipCode: "78652", city: "Pflugerville", isPrimary: true },
      { zipCode: "78660", city: "Pflugerville", isPrimary: true },
      { zipCode: "78653", city: "Manor", isPrimary: true },
      { zipCode: "78669", city: "Volente", isPrimary: true },
      { zipCode: "78610", city: "Bee Cave", isPrimary: true }
    ]
  },
  {
    county: "Williamson County",
    state: "Texas",
    stateAbbr: "TX",
    zipCodes: [
      { zipCode: "78613", city: "Cedar Park", isPrimary: true },
      { zipCode: "78717", city: "Austin" },
      { zipCode: "78729", city: "Austin" },
      { zipCode: "78628", city: "Georgetown", isPrimary: true },
      { zipCode: "78633", city: "Georgetown", isPrimary: true },
      { zipCode: "78626", city: "Georgetown" },
      { zipCode: "78627", city: "Georgetown" },
      { zipCode: "78641", city: "Leander", isPrimary: true },
      { zipCode: "78645", city: "Leander" },
      { zipCode: "78642", city: "Liberty Hill", isPrimary: true },
      { zipCode: "78664", city: "Round Rock", isPrimary: true },
      { zipCode: "78665", city: "Round Rock", isPrimary: true },
      { zipCode: "78681", city: "Round Rock", isPrimary: true },
      { zipCode: "78683", city: "Round Rock" },
      { zipCode: "78634", city: "Hutto", isPrimary: true },
      { zipCode: "78659", city: "Round Rock" },
      { zipCode: "78651", city: "Pflugerville" },
      { zipCode: "78691", city: "Pflugerville" },
      { zipCode: "78682", city: "Round Rock" },
      { zipCode: "78614", city: "Burnet" },
      { zipCode: "78615", city: "Burnet" },
      { zipCode: "78618", city: "Cedar Park" },
      { zipCode: "78619", city: "Cedar Park" }
    ]
  },
  {
    county: "Harris County",
    state: "Texas",
    stateAbbr: "TX",
    zipCodes: [
      { zipCode: "77001", city: "Houston", isPrimary: true },
      { zipCode: "77002", city: "Houston", isPrimary: true },
      { zipCode: "77003", city: "Houston", isPrimary: true },
      { zipCode: "77004", city: "Houston", isPrimary: true },
      { zipCode: "77005", city: "Houston", isPrimary: true },
      { zipCode: "77006", city: "Houston", isPrimary: true },
      { zipCode: "77007", city: "Houston", isPrimary: true },
      { zipCode: "77008", city: "Houston", isPrimary: true },
      { zipCode: "77009", city: "Houston", isPrimary: true },
      { zipCode: "77010", city: "Houston", isPrimary: true },
      { zipCode: "77011", city: "Houston", isPrimary: true },
      { zipCode: "77012", city: "Houston", isPrimary: true },
      { zipCode: "77013", city: "Houston", isPrimary: true },
      { zipCode: "77014", city: "Houston", isPrimary: true },
      { zipCode: "77015", city: "Houston", isPrimary: true },
      { zipCode: "77016", city: "Houston", isPrimary: true },
      { zipCode: "77017", city: "Houston", isPrimary: true },
      { zipCode: "77018", city: "Houston", isPrimary: true },
      { zipCode: "77019", city: "Houston", isPrimary: true },
      { zipCode: "77020", city: "Houston", isPrimary: true },
      { zipCode: "77021", city: "Houston", isPrimary: true },
      { zipCode: "77022", city: "Houston", isPrimary: true },
      { zipCode: "77023", city: "Houston", isPrimary: true },
      { zipCode: "77024", city: "Houston", isPrimary: true },
      { zipCode: "77025", city: "Houston", isPrimary: true },
      { zipCode: "77026", city: "Houston", isPrimary: true },
      { zipCode: "77027", city: "Houston", isPrimary: true },
      { zipCode: "77028", city: "Houston", isPrimary: true },
      { zipCode: "77029", city: "Houston", isPrimary: true },
      { zipCode: "77030", city: "Houston", isPrimary: true },
      { zipCode: "77031", city: "Houston", isPrimary: true },
      { zipCode: "77032", city: "Houston", isPrimary: true },
      { zipCode: "77033", city: "Houston", isPrimary: true },
      { zipCode: "77034", city: "Houston", isPrimary: true },
      { zipCode: "77035", city: "Houston", isPrimary: true },
      { zipCode: "77036", city: "Houston", isPrimary: true },
      { zipCode: "77037", city: "Houston", isPrimary: true },
      { zipCode: "77038", city: "Houston", isPrimary: true },
      { zipCode: "77039", city: "Houston", isPrimary: true },
      { zipCode: "77040", city: "Houston", isPrimary: true },
      { zipCode: "77041", city: "Houston", isPrimary: true },
      { zipCode: "77042", city: "Houston", isPrimary: true },
      { zipCode: "77043", city: "Houston", isPrimary: true },
      { zipCode: "77044", city: "Houston", isPrimary: true },
      { zipCode: "77045", city: "Houston", isPrimary: true },
      { zipCode: "77046", city: "Houston", isPrimary: true },
      { zipCode: "77047", city: "Houston", isPrimary: true },
      { zipCode: "77048", city: "Houston", isPrimary: true },
      { zipCode: "77049", city: "Houston", isPrimary: true },
      { zipCode: "77050", city: "Houston", isPrimary: true },
      { zipCode: "77051", city: "Houston", isPrimary: true },
      { zipCode: "77052", city: "Houston", isPrimary: true },
      { zipCode: "77053", city: "Houston", isPrimary: true },
      { zipCode: "77054", city: "Houston", isPrimary: true },
      { zipCode: "77055", city: "Houston", isPrimary: true },
      { zipCode: "77056", city: "Houston", isPrimary: true },
      { zipCode: "77057", city: "Houston", isPrimary: true },
      { zipCode: "77058", city: "Houston", isPrimary: true },
      { zipCode: "77059", city: "Houston", isPrimary: true },
      { zipCode: "77060", city: "Houston", isPrimary: true },
      { zipCode: "77061", city: "Houston", isPrimary: true },
      { zipCode: "77062", city: "Houston", isPrimary: true },
      { zipCode: "77063", city: "Houston", isPrimary: true },
      { zipCode: "77064", city: "Houston", isPrimary: true },
      { zipCode: "77065", city: "Houston", isPrimary: true },
      { zipCode: "77066", city: "Houston", isPrimary: true },
      { zipCode: "77067", city: "Houston", isPrimary: true },
      { zipCode: "77068", city: "Houston", isPrimary: true },
      { zipCode: "77069", city: "Houston", isPrimary: true },
      { zipCode: "77070", city: "Houston", isPrimary: true },
      { zipCode: "77071", city: "Houston", isPrimary: true },
      { zipCode: "77072", city: "Houston", isPrimary: true },
      { zipCode: "77073", city: "Houston", isPrimary: true },
      { zipCode: "77074", city: "Houston", isPrimary: true },
      { zipCode: "77075", city: "Houston", isPrimary: true },
      { zipCode: "77076", city: "Houston", isPrimary: true },
      { zipCode: "77077", city: "Houston", isPrimary: true },
      { zipCode: "77078", city: "Houston", isPrimary: true },
      { zipCode: "77079", city: "Houston", isPrimary: true },
      { zipCode: "77080", city: "Houston", isPrimary: true },
      { zipCode: "77081", city: "Houston", isPrimary: true },
      { zipCode: "77082", city: "Houston", isPrimary: true },
      { zipCode: "77083", city: "Houston", isPrimary: true },
      { zipCode: "77084", city: "Houston", isPrimary: true },
      { zipCode: "77085", city: "Houston", isPrimary: true },
      { zipCode: "77086", city: "Houston", isPrimary: true },
      { zipCode: "77087", city: "Houston", isPrimary: true },
      { zipCode: "77088", city: "Houston", isPrimary: true },
      { zipCode: "77089", city: "Houston", isPrimary: true },
      { zipCode: "77090", city: "Houston", isPrimary: true },
      { zipCode: "77091", city: "Houston", isPrimary: true },
      { zipCode: "77092", city: "Houston", isPrimary: true },
      { zipCode: "77093", city: "Houston", isPrimary: true },
      { zipCode: "77094", city: "Houston", isPrimary: true },
      { zipCode: "77095", city: "Houston", isPrimary: true },
      { zipCode: "77096", city: "Houston", isPrimary: true },
      { zipCode: "77097", city: "Houston", isPrimary: true },
      { zipCode: "77098", city: "Houston", isPrimary: true },
      { zipCode: "77099", city: "Houston", isPrimary: true },
      // Suburbs within Harris County
      { zipCode: "77338", city: "Humble", isPrimary: true },
      { zipCode: "77339", city: "Humble" },
      { zipCode: "77346", city: "Humble" },
      { zipCode: "77347", city: "Humble" },
      { zipCode: "77373", city: "Humble" },
      { zipCode: "77396", city: "Humble" },
      { zipCode: "77365", city: "Katy", isPrimary: true },
      { zipCode: "77449", city: "Katy", isPrimary: true },
      { zipCode: "77450", city: "Katy" },
      { zipCode: "77493", city: "Katy" },
      { zipCode: "77494", city: "Katy" },
      { zipCode: "77545", city: "Galena Park", isPrimary: true },
      { zipCode: "77571", city: "La Porte", isPrimary: true },
      { zipCode: "77586", city: "Seabrook", isPrimary: true }
    ]
  },
  {
    county: "Dallas County",
    state: "Texas",
    stateAbbr: "TX",
    zipCodes: [
      { zipCode: "75201", city: "Dallas", isPrimary: true },
      { zipCode: "75202", city: "Dallas", isPrimary: true },
      { zipCode: "75203", city: "Dallas", isPrimary: true },
      { zipCode: "75204", city: "Dallas", isPrimary: true },
      { zipCode: "75205", city: "Dallas", isPrimary: true },
      { zipCode: "75206", city: "Dallas", isPrimary: true },
      { zipCode: "75207", city: "Dallas", isPrimary: true },
      { zipCode: "75208", city: "Dallas", isPrimary: true },
      { zipCode: "75209", city: "Dallas", isPrimary: true },
      { zipCode: "75210", city: "Dallas", isPrimary: true },
      { zipCode: "75211", city: "Dallas", isPrimary: true },
      { zipCode: "75212", city: "Dallas", isPrimary: true },
      { zipCode: "75214", city: "Dallas", isPrimary: true },
      { zipCode: "75215", city: "Dallas", isPrimary: true },
      { zipCode: "75216", city: "Dallas", isPrimary: true },
      { zipCode: "75217", city: "Dallas", isPrimary: true },
      { zipCode: "75218", city: "Dallas", isPrimary: true },
      { zipCode: "75219", city: "Dallas", isPrimary: true },
      { zipCode: "75220", city: "Dallas", isPrimary: true },
      { zipCode: "75221", city: "Dallas", isPrimary: true },
      { zipCode: "75222", city: "Dallas", isPrimary: true },
      { zipCode: "75223", city: "Dallas", isPrimary: true },
      { zipCode: "75224", city: "Dallas", isPrimary: true },
      { zipCode: "75225", city: "Dallas", isPrimary: true },
      { zipCode: "75226", city: "Dallas", isPrimary: true },
      { zipCode: "75227", city: "Dallas", isPrimary: true },
      { zipCode: "75228", city: "Dallas", isPrimary: true },
      { zipCode: "75229", city: "Dallas", isPrimary: true },
      { zipCode: "75230", city: "Dallas", isPrimary: true },
      { zipCode: "75231", city: "Dallas", isPrimary: true },
      { zipCode: "75232", city: "Dallas", isPrimary: true },
      { zipCode: "75233", city: "Dallas", isPrimary: true },
      { zipCode: "75234", city: "Dallas", isPrimary: true },
      { zipCode: "75235", city: "Dallas", isPrimary: true },
      { zipCode: "75236", city: "Dallas", isPrimary: true },
      { zipCode: "75237", city: "Dallas", isPrimary: true },
      { zipCode: "75238", city: "Dallas", isPrimary: true },
      { zipCode: "75240", city: "Dallas", isPrimary: true },
      { zipCode: "75241", city: "Dallas", isPrimary: true },
      { zipCode: "75243", city: "Dallas", isPrimary: true },
      { zipCode: "75244", city: "Dallas", isPrimary: true },
      { zipCode: "75246", city: "Dallas", isPrimary: true },
      { zipCode: "75247", city: "Dallas", isPrimary: true },
      { zipCode: "75248", city: "Dallas", isPrimary: true },
      { zipCode: "75249", city: "Dallas", isPrimary: true },
      { zipCode: "75250", city: "Dallas", isPrimary: true },
      { zipCode: "75251", city: "Dallas", isPrimary: true },
      { zipCode: "75252", city: "Dallas", isPrimary: true },
      { zipCode: "75253", city: "Dallas", isPrimary: true },
      { zipCode: "75254", city: "Dallas", isPrimary: true },
      { zipCode: "75390", city: "Dallas", isPrimary: true },
      { zipCode: "75398", city: "Dallas", isPrimary: true }
    ]
  },
  {
    county: "Bexar County",
    state: "Texas",
    stateAbbr: "TX",
    zipCodes: [
      { zipCode: "78201", city: "San Antonio", isPrimary: true },
      { zipCode: "78202", city: "San Antonio", isPrimary: true },
      { zipCode: "78203", city: "San Antonio", isPrimary: true },
      { zipCode: "78204", city: "San Antonio", isPrimary: true },
      { zipCode: "78205", city: "San Antonio", isPrimary: true },
      { zipCode: "78206", city: "San Antonio", isPrimary: true },
      { zipCode: "78207", city: "San Antonio", isPrimary: true },
      { zipCode: "78208", city: "San Antonio", isPrimary: true },
      { zipCode: "78209", city: "San Antonio", isPrimary: true },
      { zipCode: "78210", city: "San Antonio", isPrimary: true },
      { zipCode: "78211", city: "San Antonio", isPrimary: true },
      { zipCode: "78212", city: "San Antonio", isPrimary: true },
      { zipCode: "78213", city: "San Antonio", isPrimary: true },
      { zipCode: "78214", city: "San Antonio", isPrimary: true },
      { zipCode: "78215", city: "San Antonio", isPrimary: true },
      { zipCode: "78216", city: "San Antonio", isPrimary: true },
      { zipCode: "78217", city: "San Antonio", isPrimary: true },
      { zipCode: "78218", city: "San Antonio", isPrimary: true },
      { zipCode: "78219", city: "San Antonio", isPrimary: true },
      { zipCode: "78220", city: "San Antonio", isPrimary: true },
      { zipCode: "78221", city: "San Antonio", isPrimary: true },
      { zipCode: "78222", city: "San Antonio", isPrimary: true },
      { zipCode: "78223", city: "San Antonio", isPrimary: true },
      { zipCode: "78224", city: "San Antonio", isPrimary: true },
      { zipCode: "78225", city: "San Antonio", isPrimary: true },
      { zipCode: "78226", city: "San Antonio", isPrimary: true },
      { zipCode: "78227", city: "San Antonio", isPrimary: true },
      { zipCode: "78228", city: "San Antonio", isPrimary: true },
      { zipCode: "78229", city: "San Antonio", isPrimary: true },
      { zipCode: "78230", city: "San Antonio", isPrimary: true },
      { zipCode: "78231", city: "San Antonio", isPrimary: true },
      { zipCode: "78232", city: "San Antonio", isPrimary: true },
      { zipCode: "78233", city: "San Antonio", isPrimary: true },
      { zipCode: "78234", city: "San Antonio", isPrimary: true },
      { zipCode: "78235", city: "San Antonio", isPrimary: true },
      { zipCode: "78236", city: "San Antonio", isPrimary: true },
      { zipCode: "78237", city: "San Antonio", isPrimary: true },
      { zipCode: "78238", city: "San Antonio", isPrimary: true },
      { zipCode: "78239", city: "San Antonio", isPrimary: true },
      { zipCode: "78240", city: "San Antonio", isPrimary: true },
      { zipCode: "78241", city: "San Antonio", isPrimary: true },
      { zipCode: "78242", city: "San Antonio", isPrimary: true },
      { zipCode: "78244", city: "San Antonio", isPrimary: true },
      { zipCode: "78245", city: "San Antonio", isPrimary: true },
      { zipCode: "78247", city: "San Antonio", isPrimary: true },
      { zipCode: "78248", city: "San Antonio", isPrimary: true },
      { zipCode: "78249", city: "San Antonio", isPrimary: true },
      { zipCode: "78250", city: "San Antonio", isPrimary: true },
      { zipCode: "78251", city: "San Antonio", isPrimary: true },
      { zipCode: "78252", city: "San Antonio", isPrimary: true },
      { zipCode: "78253", city: "San Antonio", isPrimary: true },
      { zipCode: "78254", city: "San Antonio", isPrimary: true },
      { zipCode: "78255", city: "San Antonio", isPrimary: true },
      { zipCode: "78256", city: "San Antonio", isPrimary: true },
      { zipCode: "78257", city: "San Antonio", isPrimary: true },
      { zipCode: "78258", city: "San Antonio", isPrimary: true },
      { zipCode: "78259", city: "San Antonio", isPrimary: true },
      { zipCode: "78260", city: "San Antonio", isPrimary: true },
      { zipCode: "78261", city: "San Antonio", isPrimary: true },
      { zipCode: "78263", city: "San Antonio", isPrimary: true },
      { zipCode: "78264", city: "San Antonio", isPrimary: true },
      { zipCode: "78265", city: "San Antonio", isPrimary: true },
      { zipCode: "78266", city: "San Antonio", isPrimary: true },
      { zipCode: "78268", city: "San Antonio", isPrimary: true },
      { zipCode: "78269", city: "San Antonio", isPrimary: true }
    ]
  },
  {
    county: "Nassau County",
    state: "New York",
    stateAbbr: "NY",
    zipCodes: [
      { zipCode: "11501", city: "Mineola", isPrimary: true },
      { zipCode: "11507", city: "Albertson", isPrimary: true },
      { zipCode: "11510", city: "Baldwin", isPrimary: true },
      { zipCode: "11516", city: "Carle Place", isPrimary: true },
      { zipCode: "11542", city: "Glen Cove", isPrimary: true },
      { zipCode: "11545", city: "Glen Head", isPrimary: true },
      { zipCode: "11548", city: "Greenvale", isPrimary: true },
      { zipCode: "11560", city: "Locust Valley", isPrimary: true },
      { zipCode: "11568", city: "Old Westbury", isPrimary: true },
      { zipCode: "11771", city: "Oyster Bay", isPrimary: true },
      { zipCode: "11791", city: "Syosset", isPrimary: true },
      { zipCode: "11793", city: "Wantagh", isPrimary: true },
      { zipCode: "11797", city: "Woodbury", isPrimary: true }
    ]
  }
];

class CountyService {
  private counties: CountyData[] = TEXAS_COUNTIES;

  // Get all available counties
  getCounties(): CountyData[] {
    return this.counties;
  }

  // Get counties by state
  getCountiesByState(stateAbbr: string): CountyData[] {
    return this.counties.filter(county => county.stateAbbr === stateAbbr);
  }

  // Get county by name and state
  getCounty(countyName: string, stateAbbr: string): CountyData | null {
    return this.counties.find(
      county => county.county === countyName && county.stateAbbr === stateAbbr
    ) || null;
  }

  // Get ZIP codes for a specific county
  getZipCodesForCounty(countyName: string, stateAbbr: string): CountyZipCodeInfo[] {
    const county = this.getCounty(countyName, stateAbbr);
    return county ? county.zipCodes : [];
  }

  // Search for county by ZIP code
  findCountyByZipCode(zipCode: string): CountyData | null {
    return this.counties.find(county =>
      county.zipCodes.some(zip => zip.zipCode === zipCode)
    ) || null;
  }

  // Get primary cities in a county
  getPrimaryCitiesInCounty(countyName: string, stateAbbr: string): string[] {
    const county = this.getCounty(countyName, stateAbbr);
    if (!county) return [];

    const primaryCities = county.zipCodes
      .filter(zip => zip.isPrimary)
      .map(zip => zip.city);

    return [...new Set(primaryCities)]; // Remove duplicates
  }

  // Get all cities in a county
  getAllCitiesInCounty(countyName: string, stateAbbr: string): string[] {
    const county = this.getCounty(countyName, stateAbbr);
    if (!county) return [];

    const allCities = county.zipCodes.map(zip => zip.city);
    return [...new Set(allCities)]; // Remove duplicates
  }
}

const countyService = new CountyService();
export default countyService;
