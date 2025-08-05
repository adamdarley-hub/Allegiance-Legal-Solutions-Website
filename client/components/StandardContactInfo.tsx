import React, { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Phone,
  Mail,
  MessageSquare,
  Globe,
  Linkedin,
  Facebook,
  Twitter,
  Instagram,
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  Shield,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

interface ContactMethod {
  id: string;
  type:
    | "email"
    | "phone"
    | "fax"
    | "mobile"
    | "website"
    | "social"
    | "messaging";
  subtype?: string; // For phone: 'office', 'mobile', 'home'; For social: 'linkedin', 'facebook', etc.
  value: string;
  label: string;
  isPrimary: boolean;
  isVerified: boolean;
  isActive: boolean;
  allowMarketing: boolean;
  doNotContact: boolean;
  notes?: string;
  verifiedAt?: string;
  verificationMethod?: string;
  createdAt: string;
  updatedAt: string;
}

interface StandardContactInfoProps {
  contacts: ContactMethod[];
  onChange: (contacts: ContactMethod[]) => void;
  entityType: "client" | "recipient" | "server" | "court" | "vendor";
  entityName?: string;
  allowedTypes?: ContactMethod["type"][];
  readOnly?: boolean;
  showVerification?: boolean;
  showPrivacyControls?: boolean;
  maxContacts?: number;
  className?: string;
}

const StandardContactInfo: React.FC<StandardContactInfoProps> = ({
  contacts,
  onChange,
  entityType,
  entityName,
  allowedTypes = ["email", "phone", "fax", "mobile", "website"],
  readOnly = false,
  showVerification = false,
  showPrivacyControls = false,
  maxContacts = 10,
  className = "",
}) => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactMethod | null>(
    null,
  );
  const [newContact, setNewContact] = useState<Partial<ContactMethod>>({
    type: "email",
    subtype: "",
    value: "",
    label: "",
    isPrimary: false,
    isVerified: false,
    isActive: true,
    allowMarketing: false,
    doNotContact: false,
    notes: "",
  });

  const contactTypeConfig = {
    email: {
      icon: Mail,
      label: "Email",
      placeholder: "email@example.com",
      validation: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      subtypes: ["primary", "work", "personal", "billing", "support"],
    },
    phone: {
      icon: Phone,
      label: "Phone",
      placeholder: "(555) 123-4567",
      validation: (value: string) =>
        /^[\+]?[1-9][\d]{0,15}$/.test(value.replace(/[\s\-\(\)]/g, "")),
      subtypes: ["office", "direct", "reception", "after_hours"],
    },
    mobile: {
      icon: Phone,
      label: "Mobile",
      placeholder: "(555) 123-4567",
      validation: (value: string) =>
        /^[\+]?[1-9][\d]{0,15}$/.test(value.replace(/[\s\-\(\)]/g, "")),
      subtypes: ["personal", "work", "emergency"],
    },
    fax: {
      icon: MessageSquare,
      label: "Fax",
      placeholder: "(555) 123-4567",
      validation: (value: string) =>
        /^[\+]?[1-9][\d]{0,15}$/.test(value.replace(/[\s\-\(\)]/g, "")),
      subtypes: ["primary", "secondary"],
    },
    website: {
      icon: Globe,
      label: "Website",
      placeholder: "https://example.com",
      validation: (value: string) =>
        /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(value),
      subtypes: ["website", "portal", "dashboard", "support"],
    },
    social: {
      icon: Linkedin,
      label: "Social Media",
      placeholder: "Profile URL or handle",
      validation: () => true,
      subtypes: ["linkedin", "facebook", "twitter", "instagram", "other"],
    },
    messaging: {
      icon: MessageSquare,
      label: "Messaging",
      placeholder: "Username or handle",
      validation: () => true,
      subtypes: ["slack", "teams", "whatsapp", "telegram", "signal"],
    },
  };

  const getContactIcon = (type: string, subtype?: string) => {
    if (type === "social" && subtype) {
      switch (subtype) {
        case "linkedin":
          return Linkedin;
        case "facebook":
          return Facebook;
        case "twitter":
          return Twitter;
        case "instagram":
          return Instagram;
        default:
          return Globe;
      }
    }
    return (
      contactTypeConfig[type as keyof typeof contactTypeConfig]?.icon || Mail
    );
  };

  const addContact = () => {
    if (!newContact.type || !newContact.value) {
      toast.error("Please fill in required fields");
      return;
    }

    const config =
      contactTypeConfig[newContact.type as keyof typeof contactTypeConfig];
    if (config && !config.validation(newContact.value)) {
      toast.error(`Invalid ${config.label.toLowerCase()} format`);
      return;
    }

    if (contacts.length >= maxContacts) {
      toast.error(`Maximum ${maxContacts} contacts allowed`);
      return;
    }

    const contact: ContactMethod = {
      id: `contact_${Date.now()}`,
      ...(newContact as ContactMethod),
      label: newContact.label || `${newContact.type} ${contacts.length + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // If this is the first contact of this type, make it primary
    const hasExistingPrimary = contacts.some(
      (c) => c.type === contact.type && c.isPrimary,
    );
    if (!hasExistingPrimary) {
      contact.isPrimary = true;
    }

    onChange([...contacts, contact]);
    resetForm();
    setShowAddDialog(false);
    toast.success("Contact added successfully");
  };

  const updateContact = (
    contactId: string,
    updates: Partial<ContactMethod>,
  ) => {
    const updatedContacts = contacts.map((contact) =>
      contact.id === contactId
        ? { ...contact, ...updates, updatedAt: new Date().toISOString() }
        : contact,
    );
    onChange(updatedContacts);
  };

  const deleteContact = (contactId: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    if (contact?.isPrimary) {
      const otherContactsOfType = contacts.filter(
        (c) => c.type === contact.type && c.id !== contactId,
      );
      if (otherContactsOfType.length > 0) {
        // Make the next contact primary
        otherContactsOfType[0].isPrimary = true;
      }
    }

    onChange(contacts.filter((c) => c.id !== contactId));
    toast.success("Contact removed");
  };

  const setPrimary = (contactId: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    if (!contact) return;

    const updatedContacts = contacts.map((c) => ({
      ...c,
      isPrimary: c.type === contact.type ? c.id === contactId : c.isPrimary,
    }));

    onChange(updatedContacts);
    toast.success("Primary contact updated");
  };

  const verifyContact = async (contactId: string) => {
    // In a real implementation, this would call a verification service
    updateContact(contactId, {
      isVerified: true,
      verifiedAt: new Date().toISOString(),
      verificationMethod: "manual",
    });
    toast.success("Contact verified");
  };

  const resetForm = () => {
    setNewContact({
      type: "email",
      subtype: "",
      value: "",
      label: "",
      isPrimary: false,
      isVerified: false,
      isActive: true,
      allowMarketing: false,
      doNotContact: false,
      notes: "",
    });
  };

  const getContactsByType = () => {
    const grouped = contacts.reduce(
      (acc, contact) => {
        if (!acc[contact.type]) {
          acc[contact.type] = [];
        }
        acc[contact.type].push(contact);
        return acc;
      },
      {} as Record<string, ContactMethod[]>,
    );

    // Sort each group by primary first, then by creation date
    Object.keys(grouped).forEach((type) => {
      grouped[type].sort((a, b) => {
        if (a.isPrimary && !b.isPrimary) return -1;
        if (!a.isPrimary && b.isPrimary) return 1;
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    });

    return grouped;
  };

  const contactsByType = getContactsByType();

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Contact Information</h3>
          {entityName && (
            <p className="text-sm text-muted-foreground">
              Contact methods for {entityName}
            </p>
          )}
        </div>

        {!readOnly && (
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={contacts.length >= maxContacts}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Contact
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Contact Method</DialogTitle>
                <DialogDescription>
                  Add a new way to contact this {entityType}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="type">Contact Type</Label>
                    <Select
                      value={newContact.type}
                      onValueChange={(value) =>
                        setNewContact((prev) => ({
                          ...prev,
                          type: value as any,
                          subtype: "",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {allowedTypes.map((type) => {
                          const config = contactTypeConfig[type];
                          const Icon = config.icon;
                          return (
                            <SelectItem key={type} value={type}>
                              <div className="flex items-center space-x-2">
                                <Icon className="h-4 w-4" />
                                <span>{config.label}</span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  {newContact.type &&
                    contactTypeConfig[
                      newContact.type as keyof typeof contactTypeConfig
                    ].subtypes.length > 0 && (
                      <div>
                        <Label htmlFor="subtype">Subtype</Label>
                        <Select
                          value={newContact.subtype}
                          onValueChange={(value) =>
                            setNewContact((prev) => ({
                              ...prev,
                              subtype: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select subtype" />
                          </SelectTrigger>
                          <SelectContent>
                            {contactTypeConfig[
                              newContact.type as keyof typeof contactTypeConfig
                            ].subtypes.map((subtype) => (
                              <SelectItem key={subtype} value={subtype}>
                                {subtype.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                </div>

                <div>
                  <Label htmlFor="value">
                    {contactTypeConfig[
                      newContact.type as keyof typeof contactTypeConfig
                    ]?.label || "Value"}
                  </Label>
                  <Input
                    id="value"
                    value={newContact.value}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        value: e.target.value,
                      }))
                    }
                    placeholder={
                      contactTypeConfig[
                        newContact.type as keyof typeof contactTypeConfig
                      ]?.placeholder
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="label">Label</Label>
                  <Input
                    id="label"
                    value={newContact.label}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        label: e.target.value,
                      }))
                    }
                    placeholder="e.g., Primary Email, Office Phone"
                  />
                </div>

                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isPrimary"
                      checked={newContact.isPrimary}
                      onCheckedChange={(checked) =>
                        setNewContact((prev) => ({
                          ...prev,
                          isPrimary: !!checked,
                        }))
                      }
                    />
                    <Label htmlFor="isPrimary">Primary contact</Label>
                  </div>

                  {showPrivacyControls && (
                    <>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="allowMarketing"
                          checked={newContact.allowMarketing}
                          onCheckedChange={(checked) =>
                            setNewContact((prev) => ({
                              ...prev,
                              allowMarketing: !!checked,
                            }))
                          }
                        />
                        <Label htmlFor="allowMarketing">Allow marketing</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="doNotContact"
                          checked={newContact.doNotContact}
                          onCheckedChange={(checked) =>
                            setNewContact((prev) => ({
                              ...prev,
                              doNotContact: !!checked,
                            }))
                          }
                        />
                        <Label htmlFor="doNotContact">Do not contact</Label>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowAddDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={addContact}>Add Contact</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {contacts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No contact information</h3>
            <p className="text-muted-foreground">
              {readOnly
                ? "No contact methods have been added yet."
                : "Add contact methods to reach this " + entityType + "."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(contactsByType).map(([type, typeContacts]) => {
            const config =
              contactTypeConfig[type as keyof typeof contactTypeConfig];
            const Icon = config.icon;

            return (
              <Card key={type}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center">
                    <Icon className="h-4 w-4 mr-2" />
                    {config.label}
                    <Badge variant="secondary" className="ml-2 text-xs">
                      {typeContacts.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {typeContacts.map((contact) => {
                    const ContactIcon = getContactIcon(
                      contact.type,
                      contact.subtype,
                    );

                    return (
                      <div
                        key={contact.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <ContactIcon className="h-4 w-4 text-muted-foreground" />

                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">
                                {contact.value}
                              </span>
                              {contact.isPrimary && (
                                <Badge variant="default" className="text-xs">
                                  Primary
                                </Badge>
                              )}
                              {contact.isVerified && showVerification && (
                                <Badge variant="secondary" className="text-xs">
                                  <Shield className="h-3 w-3 mr-1" />
                                  Verified
                                </Badge>
                              )}
                              {contact.doNotContact && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  <X className="h-3 w-3 mr-1" />
                                  Do Not Contact
                                </Badge>
                              )}
                            </div>

                            <div className="text-sm text-muted-foreground">
                              {contact.label}
                              {contact.subtype &&
                                ` • ${contact.subtype.replace("_", " ")}`}
                            </div>

                            {contact.notes && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {contact.notes}
                              </div>
                            )}
                          </div>
                        </div>

                        {!readOnly && (
                          <div className="flex items-center space-x-2">
                            {!contact.isPrimary && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setPrimary(contact.id)}
                                title="Set as primary"
                              >
                                <Check className="h-3 w-3" />
                              </Button>
                            )}

                            {showVerification && !contact.isVerified && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => verifyContact(contact.id)}
                                title="Verify contact"
                              >
                                <Shield className="h-3 w-3" />
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingContact(contact)}
                              title="Edit contact"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteContact(contact.id)}
                              title="Remove contact"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StandardContactInfo;
export type { ContactMethod };
