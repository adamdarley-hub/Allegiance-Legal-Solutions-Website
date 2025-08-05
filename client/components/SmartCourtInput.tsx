import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Alert, AlertDescription } from "./ui/alert";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  Building,
  Search,
  MapPin,
  Phone,
  Globe,
  CheckCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { courtService, type CourtInfo } from "../services/courtService";
import { toast } from "sonner";

// Simple debounce utility
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number,
): T {
  let timeout: NodeJS.Timeout | null = null;
  return ((...args: any[]) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T;
}

interface SmartCourtInputProps {
  value?: CourtInfo | null;
  onChange: (court: CourtInfo | null) => void;
  caseNumber?: string;
  onCaseNumberChange?: (caseNumber: string) => void;
  clientLocation?: {
    city?: string;
    state?: string;
    county?: string;
  };
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const SmartCourtInput: React.FC<SmartCourtInputProps> = ({
  value,
  onChange,
  caseNumber,
  onCaseNumberChange,
  clientLocation,
  disabled = false,
  required = false,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CourtInfo[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [autoFillLoading, setAutoFillLoading] = useState(false);
  const [caseNumberInput, setCaseNumberInput] = useState(caseNumber || "");
  const [caseNumberInfo, setCaseNumberInfo] = useState<any>(null);

  // Update local case number when prop changes
  useEffect(() => {
    setCaseNumberInput(caseNumber || "");
  }, [caseNumber]);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (query: string) => {
      if (query.length < 2) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const results = await courtService.autoCompleteCourt(
          query,
          clientLocation,
        );
        setSearchResults(results);
      } catch (error) {
        console.error("Search error:", error);
        toast.error("Failed to search courts");
      } finally {
        setIsSearching(false);
      }
    }, 300),
    [clientLocation],
  );

  // Handle search query changes
  useEffect(() => {
    debouncedSearch(searchQuery);
  }, [searchQuery, debouncedSearch]);

  // Auto-fill court based on case number
  const handleCaseNumberChange = async (newCaseNumber: string) => {
    setCaseNumberInput(newCaseNumber);
    onCaseNumberChange?.(newCaseNumber);

    if (newCaseNumber.length >= 6) {
      setAutoFillLoading(true);
      try {
        // Parse case number to get info
        const info = courtService.parseCaseNumber(newCaseNumber);
        setCaseNumberInfo(info);

        // Try to find court based on case number and location
        const court = await courtService.getCourtFromCaseNumber(
          newCaseNumber,
          clientLocation,
        );

        if (court) {
          onChange(court);
          toast.success("Court information auto-filled from case number");
        } else {
          // If no exact match, show case info but don't change court
          if (info.caseType !== "unknown") {
            toast.info(
              `Case type detected: ${info.caseType}${info.filingYear ? ` (${info.filingYear})` : ""}`,
            );
          }
        }
      } catch (error) {
        console.error("Auto-fill error:", error);
        toast.error("Failed to auto-fill court information");
      } finally {
        setAutoFillLoading(false);
      }
    } else {
      setCaseNumberInfo(null);
    }
  };

  // Handle court selection
  const handleCourtSelect = (court: CourtInfo) => {
    onChange(court);
    setIsOpen(false);
    setSearchQuery("");
  };

  // Clear court selection
  const handleClear = () => {
    onChange(null);
    setSearchQuery("");
  };

  // Validate current court address
  const handleValidateAddress = async () => {
    if (!value?.address) return;

    setAutoFillLoading(true);
    try {
      const validatedCourt = await courtService.validateCourtAddress(
        value.address,
      );
      if (validatedCourt) {
        onChange({
          ...value,
          ...validatedCourt,
          courtName: value.courtName, // Keep original court name
        });
        toast.success("Address validated and coordinates updated");
      } else {
        toast.warning("Could not validate address");
      }
    } catch (error) {
      console.error("Validation error:", error);
      toast.error("Failed to validate address");
    } finally {
      setAutoFillLoading(false);
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Case Number Input */}
      <div>
        <Label htmlFor="caseNumber">
          Case Number
          {autoFillLoading && (
            <Loader2 className="inline h-3 w-3 ml-2 animate-spin" />
          )}
        </Label>
        <Input
          id="caseNumber"
          value={caseNumberInput}
          onChange={(e) => handleCaseNumberChange(e.target.value)}
          placeholder="Enter case number (e.g., CV-2024-1234)"
          disabled={disabled}
          className="mt-1"
        />

        {caseNumberInfo && (
          <div className="mt-2 flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {caseNumberInfo.caseType?.replace("_", " ")}
            </Badge>
            {caseNumberInfo.filingYear && (
              <Badge variant="secondary" className="text-xs">
                {caseNumberInfo.filingYear}
              </Badge>
            )}
            {caseNumberInfo.jurisdiction && (
              <Badge variant="secondary" className="text-xs">
                {caseNumberInfo.jurisdiction} jurisdiction
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Court Selection */}
      <div>
        <Label htmlFor="court">
          Court {required && <span className="text-red-500">*</span>}
        </Label>

        {value ? (
          // Selected Court Display
          <Card className="mt-1">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <h4 className="font-medium">{value.courtName}</h4>
                    <Badge variant="outline" className="text-xs">
                      {value.courtType}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-3 w-3" />
                      <span>{value.address}</span>
                    </div>
                    <div className="ml-5">
                      {value.city}, {value.state} {value.zipCode}
                    </div>
                    {value.county && (
                      <div className="ml-5">{value.county} County</div>
                    )}

                    {value.phone && (
                      <div className="flex items-center space-x-2">
                        <Phone className="h-3 w-3" />
                        <span>{value.phone}</span>
                      </div>
                    )}

                    {value.website && (
                      <div className="flex items-center space-x-2">
                        <Globe className="h-3 w-3" />
                        <a
                          href={value.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          Court Website
                        </a>
                      </div>
                    )}
                  </div>

                  {value.coordinates && (
                    <div className="mt-2 flex items-center space-x-2">
                      <CheckCircle className="h-3 w-3 text-green-600" />
                      <span className="text-xs text-green-600">
                        Address verified
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleValidateAddress}
                    disabled={autoFillLoading}
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Validate
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClear}
                    disabled={disabled}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          // Court Search/Selection
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start mt-1"
                disabled={disabled}
              >
                <Search className="h-4 w-4 mr-2" />
                Search for court...
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
              <Command>
                <CommandInput
                  placeholder="Search courts..."
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                />
                <CommandList>
                  {isSearching ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Searching...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <CommandEmpty>
                      {searchQuery.length >= 2
                        ? "No courts found."
                        : "Enter at least 2 characters to search."}
                    </CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {searchResults.map((court, index) => (
                        <CommandItem
                          key={index}
                          value={court.courtName}
                          onSelect={() => handleCourtSelect(court)}
                          className="cursor-pointer"
                        >
                          <div className="flex-1">
                            <div className="font-medium">{court.courtName}</div>
                            <div className="text-sm text-muted-foreground">
                              {court.city}, {court.state}
                              {court.county && ` • ${court.county} County`}
                            </div>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {court.courtType}
                              </Badge>
                              {court.coordinates && (
                                <Badge variant="secondary" className="text-xs">
                                  Verified
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Help Text */}
      {!value && caseNumberInput && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Enter a case number above to automatically detect and fill court
            information, or search for a court manually.
          </AlertDescription>
        </Alert>
      )}

      {clientLocation && (
        <div className="text-xs text-muted-foreground">
          Searching courts near: {clientLocation.city}, {clientLocation.state}
          {clientLocation.county && ` (${clientLocation.county} County)`}
        </div>
      )}
    </div>
  );
};

export default SmartCourtInput;
