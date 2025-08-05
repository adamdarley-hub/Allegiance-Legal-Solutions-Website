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
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback, AvatarInitials } from "./ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Checkbox } from "./ui/checkbox";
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
  MessageSquare,
  Send,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Pin,
  Clock,
  User,
  Shield,
  Bell,
  Plus,
  Filter,
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface JobNote {
  id: string;
  jobId: string;
  type: "internal" | "client_visible" | "system" | "status_change";
  category:
    | "general"
    | "service_instruction"
    | "billing"
    | "legal"
    | "urgent"
    | "follow_up";
  subject?: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  isVisible: boolean;
  isPinned: boolean;
  isUrgent: boolean;
  mentionedUsers?: string[];
  attachments?: Array<{
    id: string;
    name: string;
    url: string;
  }>;
  createdAt: string;
  updatedAt?: string;
  editedBy?: string;
}

interface JobNotesSystemProps {
  jobId: string;
  userRole: string;
  allowClientAccess?: boolean;
}

const JobNotesSystem: React.FC<JobNotesSystemProps> = ({
  jobId,
  userRole,
  allowClientAccess = false,
}) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<JobNote[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newNoteType, setNewNoteType] = useState<"internal" | "client_visible">(
    "internal",
  );
  const [newNoteCategory, setNewNoteCategory] = useState<string>("general");
  const [newNoteSubject, setNewNoteSubject] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingNote, setEditingNote] = useState<JobNote | null>(null);
  const [filter, setFilter] = useState<{
    type: string;
    category: string;
    urgentOnly: boolean;
    pinnedOnly: boolean;
  }>({
    type: "all",
    category: "all",
    urgentOnly: false,
    pinnedOnly: false,
  });
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadNotes();
  }, [jobId]);

  const loadNotes = async () => {
    try {
      const response = await fetch(`/api/jobs/${jobId}/notes`);
      if (response.ok) {
        const data = await response.json();
        setNotes(data.notes || []);
      }
    } catch (error) {
      console.error("Failed to load notes:", error);
    }
  };

  const canUserSeeNote = (note: JobNote): boolean => {
    // System and status change notes are visible to all
    if (["system", "status_change"].includes(note.type)) return true;

    // Client users can only see client_visible notes
    if (userRole === "client") {
      return note.type === "client_visible" && note.isVisible;
    }

    // Internal users can see all notes
    return true;
  };

  const canUserEditNote = (note: JobNote): boolean => {
    // Users can edit their own notes (except system notes)
    if (note.authorId === user?.id && note.type !== "system") return true;

    // Admins and managers can edit most notes
    if (["admin", "manager"].includes(userRole) && note.type !== "system")
      return true;

    return false;
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast.error("Please enter a note");
      return;
    }

    setIsSubmitting(true);
    try {
      const noteData = {
        jobId,
        type: newNoteType,
        category: newNoteCategory,
        subject: newNoteSubject.trim() || undefined,
        content: newNote.trim(),
        isVisible: true,
        isPinned: false,
        isUrgent,
      };

      const response = await fetch(`/api/jobs/${jobId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      });

      if (response.ok) {
        const data = await response.json();
        setNotes((prev) => [data.note, ...prev]);
        setNewNote("");
        setNewNoteSubject("");
        setIsUrgent(false);
        setShowAddDialog(false);
        toast.success("Note added successfully");
      } else {
        throw new Error("Failed to add note");
      }
    } catch (error) {
      console.error("Failed to add note:", error);
      toast.error("Failed to add note");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditNote = async (noteId: string, updates: Partial<JobNote>) => {
    try {
      const response = await fetch(`/api/jobs/${jobId}/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        const data = await response.json();
        setNotes((prev) =>
          prev.map((note) => (note.id === noteId ? data.note : note)),
        );
        setEditingNote(null);
        toast.success("Note updated successfully");
      } else {
        throw new Error("Failed to update note");
      }
    } catch (error) {
      console.error("Failed to update note:", error);
      toast.error("Failed to update note");
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("Are you sure you want to delete this note?")) return;

    try {
      const response = await fetch(`/api/jobs/${jobId}/notes/${noteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setNotes((prev) => prev.filter((note) => note.id !== noteId));
        toast.success("Note deleted successfully");
      } else {
        throw new Error("Failed to delete note");
      }
    } catch (error) {
      console.error("Failed to delete note:", error);
      toast.error("Failed to delete note");
    }
  };

  const toggleNotePin = async (noteId: string, isPinned: boolean) => {
    await handleEditNote(noteId, { isPinned });
  };

  const toggleNoteVisibility = async (noteId: string, isVisible: boolean) => {
    await handleEditNote(noteId, { isVisible });
  };

  const filteredNotes = notes.filter((note) => {
    if (!canUserSeeNote(note)) return false;

    // Apply filters
    if (filter.type !== "all" && note.type !== filter.type) return false;
    if (filter.category !== "all" && note.category !== filter.category)
      return false;
    if (filter.urgentOnly && !note.isUrgent) return false;
    if (filter.pinnedOnly && !note.isPinned) return false;

    // Apply search
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        note.content.toLowerCase().includes(searchLower) ||
        note.subject?.toLowerCase().includes(searchLower) ||
        note.authorName.toLowerCase().includes(searchLower)
      );
    }

    return true;
  });

  const pinnedNotes = filteredNotes.filter((note) => note.isPinned);
  const regularNotes = filteredNotes.filter((note) => !note.isPinned);

  const getNoteTypeColor = (type: string) => {
    switch (type) {
      case "internal":
        return "bg-blue-100 text-blue-800";
      case "client_visible":
        return "bg-green-100 text-green-800";
      case "system":
        return "bg-gray-100 text-gray-800";
      case "status_change":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "urgent":
        return "🚨";
      case "billing":
        return "💰";
      case "legal":
        return "⚖️";
      case "follow_up":
        return "🔄";
      case "service_instruction":
        return "📋";
      default:
        return "📝";
    }
  };

  const renderNote = (note: JobNote) => (
    <Card
      key={note.id}
      className={`${note.isPinned ? "border-yellow-200 bg-yellow-50" : ""} ${note.isUrgent ? "border-red-200" : ""}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback>
                {note.authorName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-medium text-sm">{note.authorName}</span>
                <Badge variant="outline" className="text-xs">
                  {note.authorRole}
                </Badge>
                <Badge className={`text-xs ${getNoteTypeColor(note.type)}`}>
                  {note.type.replace("_", " ")}
                </Badge>
                {note.isUrgent && (
                  <Badge variant="destructive" className="text-xs">
                    Urgent
                  </Badge>
                )}
              </div>
              <div className="flex items-center space-x-2 text-xs text-muted-foreground mt-1">
                <Clock className="h-3 w-3" />
                <span>{new Date(note.createdAt).toLocaleString()}</span>
                {note.updatedAt && (
                  <>
                    <span>•</span>
                    <span>
                      Edited {new Date(note.updatedAt).toLocaleString()}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <span className="text-lg">{getCategoryIcon(note.category)}</span>
            {note.isPinned && <Pin className="h-4 w-4 text-yellow-600" />}
            {canUserEditNote(note) && (
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleNotePin(note.id, !note.isPinned)}
                >
                  <Pin
                    className={`h-3 w-3 ${note.isPinned ? "text-yellow-600" : "text-gray-400"}`}
                  />
                </Button>
                {note.type === "client_visible" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      toggleNoteVisibility(note.id, !note.isVisible)
                    }
                  >
                    {note.isVisible ? (
                      <Eye className="h-3 w-3 text-green-600" />
                    ) : (
                      <EyeOff className="h-3 w-3 text-gray-400" />
                    )}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingNote(note)}
                >
                  <Edit3 className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteNote(note.id)}
                >
                  <Trash2 className="h-3 w-3 text-red-500" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {note.subject && <h4 className="font-medium mb-2">{note.subject}</h4>}
        <div className="whitespace-pre-wrap text-sm">{note.content}</div>

        {note.attachments && note.attachments.length > 0 && (
          <div className="mt-3 space-y-1">
            <span className="text-xs text-muted-foreground">Attachments:</span>
            {note.attachments.map((attachment) => (
              <div key={attachment.id} className="text-xs text-blue-600">
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {attachment.name}
                </a>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      {/* Header and Add Note */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium flex items-center">
            <MessageSquare className="h-5 w-5 mr-2" />
            Job Notes & Comments
          </h3>
          <p className="text-sm text-muted-foreground">
            Track communication and important information about this job
          </p>
        </div>

        {userRole !== "client" && (
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Note
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Job Note</DialogTitle>
                <DialogDescription>
                  Add a note or comment about this job
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Note Type</label>
                    <Select value={newNoteType} onValueChange={setNewNoteType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="internal">Internal Only</SelectItem>
                        <SelectItem value="client_visible">
                          Client Visible
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Category</label>
                    <Select
                      value={newNoteCategory}
                      onValueChange={setNewNoteCategory}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="service_instruction">
                          Service Instructions
                        </SelectItem>
                        <SelectItem value="billing">Billing</SelectItem>
                        <SelectItem value="legal">Legal</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="follow_up">Follow Up</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">
                    Subject (Optional)
                  </label>
                  <input
                    type="text"
                    className="w-full mt-1 px-3 py-2 border rounded-md"
                    value={newNoteSubject}
                    onChange={(e) => setNewNoteSubject(e.target.value)}
                    placeholder="Brief subject line"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Note Content</label>
                  <Textarea
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Enter your note here..."
                    rows={5}
                    className="mt-1"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="urgent"
                    checked={isUrgent}
                    onCheckedChange={setIsUrgent}
                  />
                  <label htmlFor="urgent" className="text-sm">
                    Mark as urgent
                  </label>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowAddDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleAddNote} disabled={isSubmitting}>
                    <Send className="h-4 w-4 mr-2" />
                    {isSubmitting ? "Adding..." : "Add Note"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search notes..."
                className="w-full px-3 py-2 border rounded-md text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select
              value={filter.type}
              onValueChange={(value) =>
                setFilter((prev) => ({ ...prev, type: value }))
              }
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="internal">Internal</SelectItem>
                <SelectItem value="client_visible">Client Visible</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="urgent-filter"
                checked={filter.urgentOnly}
                onCheckedChange={(checked) =>
                  setFilter((prev) => ({ ...prev, urgentOnly: !!checked }))
                }
              />
              <label htmlFor="urgent-filter" className="text-sm">
                Urgent only
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notes List */}
      <div className="space-y-4">
        {pinnedNotes.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center">
              <Pin className="h-4 w-4 mr-1" />
              Pinned Notes
            </h4>
            <div className="space-y-3">{pinnedNotes.map(renderNote)}</div>
            {regularNotes.length > 0 && <Separator className="my-6" />}
          </div>
        )}

        {regularNotes.length > 0 ? (
          <div className="space-y-3">{regularNotes.map(renderNote)}</div>
        ) : (
          pinnedNotes.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No notes yet</h3>
                <p className="text-muted-foreground">
                  {userRole === "client"
                    ? "No notes are available for this job yet."
                    : "Start the conversation by adding the first note."}
                </p>
              </CardContent>
            </Card>
          )
        )}
      </div>
    </div>
  );
};

export default JobNotesSystem;
