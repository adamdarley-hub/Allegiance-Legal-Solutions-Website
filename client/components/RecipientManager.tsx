import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Alert, AlertDescription } from "./ui/alert";
import AddressAutocomplete from "./AddressAutocomplete";
import {
  User,
  Users,
  Building,
  MapPin,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Phone,
  Mail,
  Calendar,
  AlertTriangle,
  Shield,
  Home,
  Briefcase,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";

// Enhanced Recipient interface
interface RecipientAddress {
  id: string;
  type: "primary" | "secondary" | "work" | "alternate";
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  country: string;
  isValidated: boolean;
  isPrimary: boolean;
  deliveryInstructions?: string;
  accessCodes?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface RecipientContact {
  id: string;
  type: "email" | "phone" | "fax";
  value: string;
  label: string;
  isPrimary: boolean;
  isVerified: boolean;
  createdAt: string;
}

interface Recipient {
  id: string;
  type: "individual" | "organization" | "entity" | "government";

  // Individual fields
  firstName?: string;
  lastName?: string;
  middleName?: string;
  suffix?: string;
  preferredName?: string;
  dateOfBirth?: string;
  socialSecurityNumber?: string; // Encrypted/hashed in real implementation
  gender?: "male" | "female" | "other" | "prefer_not_to_say";

  // Organization fields
  organizationName?: string;
  organizationType?:
    | "corporation"
    | "llc"
    | "partnership"
    | "nonprofit"
    | "government"
    | "other";
  registeredAgent?: string;
  ein?: string; // Employer Identification Number
  businessLicense?: string;

  // Common fields
  displayName: string; // Computed field for easy display
  aliases: string[]; // Known as, DBA, etc.
  description?: string;

  // Contact information
  contacts: RecipientContact[];
  addresses: RecipientAddress[];

  // Service preferences
  servicePreference:
    | "personal"
    | "substitute"
    | "posted"
    | "certified_mail"
    | "any";
  serviceRestrictions: string[];
  timeRestrictions: {
    preferredDays: string[];
    preferredTimes: string;
    avoidDays: string[];
    avoidTimes: string;
  };
  locationPreferences: {
    preferHome: boolean;
    preferWork: boolean;
    avoidPublic: boolean;
    specialInstructions: string;
  };

  // Legal and service metadata
  relationship:
    | "defendant"
    | "plaintiff"
    | "witness"
    | "registered_agent"
    | "guardian"
    | "other";
  relationshipDetails?: string;
  isMinor: boolean;
  requiresGuardian: boolean;
  guardianInfo?: {
    name: string;
    relationship: string;
    contact: string;
  };

  // Special handling
  requiresSpecialHandling: boolean;
  specialHandlingNotes?: string;
  isHighRisk: boolean;
  riskFactors: string[];
  securityConcerns?: string;

  // Historical data
  previousAttempts: number;
  lastServiceDate?: string;
  serviceSuccess: boolean;
  serviceHistory: Array<{
    jobId: string;
    date: string;
    outcome: string;
    notes: string;
  }>;

  // Tags and categorization
  tags: string[];
  category: string;
  priority: "low" | "normal" | "high" | "urgent";

  // Status and metadata
  isActive: boolean;
  isVerified: boolean;
  verificationDate?: string;
  verificationMethod?: string;

  // Audit fields
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  lastAccessedAt?: string;

  // Privacy and compliance
  consentToContact: boolean;
  consentDate?: string;
  privacyFlags: string[];
  doNotContact: boolean;
  doNotContactReason?: string;
}

interface RecipientManagerProps {
  mode?: "standalone" | "selection" | "embedded";
  onRecipientSelect?: (recipient: Recipient) => void;
  selectedRecipients?: string[];
  allowMultiSelect?: boolean;
  jobId?: string;
}

const RecipientManager: React.FC<RecipientManagerProps> = ({
  mode = "standalone",
  onRecipientSelect,
  selectedRecipients = [],
  allowMultiSelect = false,
  jobId,
}) => {
  const { user } = useAuth();
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingRecipient, setEditingRecipient] = useState<Recipient | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState("list");

  // Filters
  const [filters, setFilters] = useState({
    type: "all",
    relationship: "all",
    isActive: true,
    requiresSpecialHandling: false,
    isHighRisk: false,
  });

  // New recipient form state
  const [newRecipient, setNewRecipient] = useState<Partial<Recipient>>({
    type: "individual",
    servicePreference: "personal",
    relationship: "defendant",
    isMinor: false,
    requiresGuardian: false,
    requiresSpecialHandling: false,
    isHighRisk: false,
    isActive: true,
    isVerified: false,
    consentToContact: true,
    doNotContact: false,
    aliases: [],
    contacts: [],
    addresses: [],
    serviceRestrictions: [],
    timeRestrictions: {
      preferredDays: [],
      preferredTimes: "",
      avoidDays: [],
      avoidTimes: "",
    },
    locationPreferences: {
      preferHome: true,
      preferWork: false,
      avoidPublic: false,
      specialInstructions: "",
    },
    riskFactors: [],
    tags: [],
    priority: "normal",
    serviceHistory: [],
    privacyFlags: [],
  });

  useEffect(() => {
    loadRecipients();
  }, []);

  const loadRecipients = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      const response = await fetch(
        `/api/recipients?workspaceId=${workspaceId}`,
      );
      if (response.ok) {
        const data = await response.json();
        setRecipients(data.recipients || []);
      }
    } catch (error) {
      console.error("Failed to load recipients:", error);
      toast.error("Failed to load recipients");
    } finally {
      setLoading(false);
    }
  };

  const generateDisplayName = (recipient: Partial<Recipient>): string => {
    if (recipient.type === "individual") {
      const parts = [recipient.firstName, recipient.lastName].filter(Boolean);
      return parts.join(" ") || "Unnamed Individual";
    } else {
      return recipient.organizationName || "Unnamed Organization";
    }
  };

  const addAddress = () => {
    const newAddress: RecipientAddress = {
      id: `addr_${Date.now()}`,
      type: "primary",
      label: "Primary Address",
      street: "",
      city: "",
      state: "",
      zipCode: "",
      county: "",
      country: "US",
      isValidated: false,
      isPrimary: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setNewRecipient((prev) => ({
      ...prev,
      addresses: [...(prev.addresses || []), newAddress],
    }));
  };

  const addContact = (type: "email" | "phone" | "fax") => {
    const newContact: RecipientContact = {
      id: `contact_${Date.now()}`,
      type,
      value: "",
      label:
        type === "email"
          ? "Primary Email"
          : type === "phone"
            ? "Primary Phone"
            : "Fax",
      isPrimary: (newRecipient.contacts?.length || 0) === 0,
      isVerified: false,
      createdAt: new Date().toISOString(),
    };

    setNewRecipient((prev) => ({
      ...prev,
      contacts: [...(prev.contacts || []), newContact],
    }));
  };

  const updateContact = (contactId: string, field: string, value: any) => {
    setNewRecipient((prev) => ({
      ...prev,
      contacts:
        prev.contacts?.map((contact) =>
          contact.id === contactId ? { ...contact, [field]: value } : contact,
        ) || [],
    }));
  };

  const updateAddress = (addressId: string, field: string, value: any) => {
    setNewRecipient((prev) => ({
      ...prev,
      addresses:
        prev.addresses?.map((address) =>
          address.id === addressId ? { ...address, [field]: value } : address,
        ) || [],
    }));
  };

  const removeContact = (contactId: string) => {
    setNewRecipient((prev) => ({
      ...prev,
      contacts:
        prev.contacts?.filter((contact) => contact.id !== contactId) || [],
    }));
  };

  const removeAddress = (addressId: string) => {
    setNewRecipient((prev) => ({
      ...prev,
      addresses:
        prev.addresses?.filter((address) => address.id !== addressId) || [],
    }));
  };

  const handleSaveRecipient = async () => {
    try {
      const displayName = generateDisplayName(newRecipient);
      const recipientData = {
        ...newRecipient,
        displayName,
        createdAt: new Date().toISOString(),
        createdBy: user?.id || "",
        updatedAt: new Date().toISOString(),
        updatedBy: user?.id || "",
      };

      const response = await fetch("/api/recipients/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipientData),
      });

      if (response.ok) {
        const data = await response.json();
        setRecipients((prev) => [data.recipient, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success("Recipient created successfully");
      } else {
        throw new Error("Failed to create recipient");
      }
    } catch (error) {
      console.error("Failed to save recipient:", error);
      toast.error("Failed to save recipient");
    }
  };

  const resetForm = () => {
    setNewRecipient({
      type: "individual",
      servicePreference: "personal",
      relationship: "defendant",
      isMinor: false,
      requiresGuardian: false,
      requiresSpecialHandling: false,
      isHighRisk: false,
      isActive: true,
      isVerified: false,
      consentToContact: true,
      doNotContact: false,
      aliases: [],
      contacts: [],
      addresses: [],
      serviceRestrictions: [],
      timeRestrictions: {
        preferredDays: [],
        preferredTimes: "",
        avoidDays: [],
        avoidTimes: "",
      },
      locationPreferences: {
        preferHome: true,
        preferWork: false,
        avoidPublic: false,
        specialInstructions: "",
      },
      riskFactors: [],
      tags: [],
      priority: "normal",
      serviceHistory: [],
      privacyFlags: [],
    });
  };

  const filteredRecipients = recipients.filter((recipient) => {
    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        recipient.displayName.toLowerCase().includes(searchLower) ||
        recipient.firstName?.toLowerCase().includes(searchLower) ||
        recipient.lastName?.toLowerCase().includes(searchLower) ||
        recipient.organizationName?.toLowerCase().includes(searchLower) ||
        recipient.aliases.some((alias) =>
          alias.toLowerCase().includes(searchLower),
        );

      if (!matchesSearch) return false;
    }

    // Type filter
    if (filters.type !== "all" && recipient.type !== filters.type) return false;

    // Relationship filter
    if (
      filters.relationship !== "all" &&
      recipient.relationship !== filters.relationship
    )
      return false;

    // Status filters
    if (filters.isActive && !recipient.isActive) return false;
    if (filters.requiresSpecialHandling && !recipient.requiresSpecialHandling)
      return false;
    if (filters.isHighRisk && !recipient.isHighRisk) return false;

    return true;
  });

  const renderBasicInfo = () => (
    <div className="space-y-4">
      <div>
        <Label>Recipient Type</Label>
        <Select
          value={newRecipient.type}
          onValueChange={(value) =>
            setNewRecipient((prev) => ({ ...prev, type: value as any }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="individual">Individual</SelectItem>
            <SelectItem value="organization">Organization</SelectItem>
            <SelectItem value="entity">Legal Entity</SelectItem>
            <SelectItem value="government">Government Agency</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {newRecipient.type === "individual" ? (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>First Name</Label>
            <Input
              value={newRecipient.firstName || ""}
              onChange={(e) =>
                setNewRecipient((prev) => ({
                  ...prev,
                  firstName: e.target.value,
                }))
              }
              placeholder="First name"
            />
          </div>
          <div>
            <Label>Last Name</Label>
            <Input
              value={newRecipient.lastName || ""}
              onChange={(e) =>
                setNewRecipient((prev) => ({
                  ...prev,
                  lastName: e.target.value,
                }))
              }
              placeholder="Last name"
            />
          </div>
          <div>
            <Label>Middle Name</Label>
            <Input
              value={newRecipient.middleName || ""}
              onChange={(e) =>
                setNewRecipient((prev) => ({
                  ...prev,
                  middleName: e.target.value,
                }))
              }
              placeholder="Middle name"
            />
          </div>
          <div>
            <Label>Suffix</Label>
            <Input
              value={newRecipient.suffix || ""}
              onChange={(e) =>
                setNewRecipient((prev) => ({ ...prev, suffix: e.target.value }))
              }
              placeholder="Jr., Sr., III, etc."
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label>Organization Name</Label>
            <Input
              value={newRecipient.organizationName || ""}
              onChange={(e) =>
                setNewRecipient((prev) => ({
                  ...prev,
                  organizationName: e.target.value,
                }))
              }
              placeholder="Organization or entity name"
            />
          </div>
          <div>
            <Label>Organization Type</Label>
            <Select
              value={newRecipient.organizationType}
              onValueChange={(value) =>
                setNewRecipient((prev) => ({
                  ...prev,
                  organizationType: value as any,
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="corporation">Corporation</SelectItem>
                <SelectItem value="llc">LLC</SelectItem>
                <SelectItem value="partnership">Partnership</SelectItem>
                <SelectItem value="nonprofit">Nonprofit</SelectItem>
                <SelectItem value="government">Government</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Relationship</Label>
          <Select
            value={newRecipient.relationship}
            onValueChange={(value) =>
              setNewRecipient((prev) => ({
                ...prev,
                relationship: value as any,
              }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="defendant">Defendant</SelectItem>
              <SelectItem value="plaintiff">Plaintiff</SelectItem>
              <SelectItem value="witness">Witness</SelectItem>
              <SelectItem value="registered_agent">Registered Agent</SelectItem>
              <SelectItem value="guardian">Guardian</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Priority</Label>
          <Select
            value={newRecipient.priority}
            onValueChange={(value) =>
              setNewRecipient((prev) => ({ ...prev, priority: value as any }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="isMinor"
            checked={newRecipient.isMinor}
            onCheckedChange={(checked) =>
              setNewRecipient((prev) => ({ ...prev, isMinor: !!checked }))
            }
          />
          <Label htmlFor="isMinor">Is Minor</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="requiresSpecialHandling"
            checked={newRecipient.requiresSpecialHandling}
            onCheckedChange={(checked) =>
              setNewRecipient((prev) => ({
                ...prev,
                requiresSpecialHandling: !!checked,
              }))
            }
          />
          <Label htmlFor="requiresSpecialHandling">
            Special Handling Required
          </Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="isHighRisk"
            checked={newRecipient.isHighRisk}
            onCheckedChange={(checked) =>
              setNewRecipient((prev) => ({ ...prev, isHighRisk: !!checked }))
            }
          />
          <Label htmlFor="isHighRisk">High Risk</Label>
        </div>
      </div>
    </div>
  );

  const renderContactInfo = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Contact Information</h4>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => addContact("email")}
          >
            <Mail className="h-4 w-4 mr-1" />
            Email
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => addContact("phone")}
          >
            <Phone className="h-4 w-4 mr-1" />
            Phone
          </Button>
          <Button variant="outline" size="sm" onClick={() => addContact("fax")}>
            <Briefcase className="h-4 w-4 mr-1" />
            Fax
          </Button>
        </div>
      </div>

      {newRecipient.contacts?.map((contact, index) => (
        <Card key={contact.id}>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between mb-3">
              <Badge variant="outline">{contact.type}</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeContact(contact.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Label</Label>
                <Input
                  value={contact.label}
                  onChange={(e) =>
                    updateContact(contact.id, "label", e.target.value)
                  }
                  placeholder="e.g., Primary Email"
                />
              </div>
              <div>
                <Label>Value</Label>
                <Input
                  value={contact.value}
                  onChange={(e) =>
                    updateContact(contact.id, "value", e.target.value)
                  }
                  placeholder={
                    contact.type === "email"
                      ? "email@example.com"
                      : "(555) 123-4567"
                  }
                />
              </div>
            </div>
            <div className="mt-3 flex items-center space-x-2">
              <Checkbox
                id={`primary-${contact.id}`}
                checked={contact.isPrimary}
                onCheckedChange={(checked) =>
                  updateContact(contact.id, "isPrimary", !!checked)
                }
              />
              <Label htmlFor={`primary-${contact.id}`}>
                Primary {contact.type}
              </Label>
            </div>
          </CardContent>
        </Card>
      ))}

      {(!newRecipient.contacts || newRecipient.contacts.length === 0) && (
        <div className="text-center py-8 text-muted-foreground">
          <Mail className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No contact information added yet</p>
          <p className="text-sm">Add email, phone, or fax contact methods</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {mode === "standalone" && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Recipients</h2>
            <p className="text-muted-foreground">
              Manage people and entities to be served
            </p>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Recipient
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Recipient</DialogTitle>
                <DialogDescription>
                  Create a detailed recipient profile for process service
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="contact">Contact</TabsTrigger>
                  <TabsTrigger value="addresses">Addresses</TabsTrigger>
                  <TabsTrigger value="service">Service Prefs</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="mt-4">
                  {renderBasicInfo()}
                </TabsContent>

                <TabsContent value="contact" className="mt-4">
                  {renderContactInfo()}
                </TabsContent>

                <TabsContent value="addresses" className="mt-4">
                  <div>Address management placeholder</div>
                </TabsContent>

                <TabsContent value="service" className="mt-4">
                  <div>Service preferences placeholder</div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveRecipient}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Recipient
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Recipients list or selection interface */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recipients List</CardTitle>
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search recipients..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading recipients...</div>
          ) : filteredRecipients.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No recipients found</h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "Try adjusting your search terms."
                  : "Add your first recipient to get started."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Relationship</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecipients.map((recipient) => (
                  <TableRow key={recipient.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            recipient.type === "individual"
                              ? "bg-blue-100"
                              : "bg-green-100"
                          }`}
                        >
                          {recipient.type === "individual" ? (
                            <User className="h-4 w-4" />
                          ) : (
                            <Building className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div className="font-medium">
                            {recipient.displayName}
                          </div>
                          {recipient.aliases.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                              AKA: {recipient.aliases.join(", ")}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{recipient.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {recipient.relationship}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {recipient.contacts.find((c) => c.isPrimary)?.value ||
                          "No contact"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Badge
                          variant={recipient.isActive ? "default" : "secondary"}
                        >
                          {recipient.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {recipient.isHighRisk && (
                          <Badge variant="destructive" className="text-xs">
                            High Risk
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RecipientManager;
export type { Recipient, RecipientAddress, RecipientContact };
