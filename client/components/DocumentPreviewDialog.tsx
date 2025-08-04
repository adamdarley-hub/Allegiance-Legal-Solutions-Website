import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, Download, FileText } from "lucide-react";
import { logAuditEvent, validateSession } from "../utils/soc2Security";

interface Document {
  id: string;
  title: string;
  downloadUrl: string;
  pageCount?: number;
  receivedAt?: string;
  upload?: any;
}

interface DocumentPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
  getProxyDownloadUrl: (url: string) => string;
}

const DocumentPreviewDialog: React.FC<DocumentPreviewDialogProps> = ({
  isOpen,
  onClose,
  document,
  getProxyDownloadUrl,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Reset page when document changes
  useEffect(() => {
    if (document) {
      setCurrentPage(1);
      setIsLoading(true);
    }
  }, [document]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= (document?.pageCount || 1)) {
      setCurrentPage(page);
    }
  };

  const handleDownload = async () => {
    try {
      const session = validateSession();
      if (session && document) {
        await logAuditEvent({
          eventType: 'document_download',
          userId: session.userId,
          userRole: session.role,
          resource: `/documents/${document.id}`,
          action: 'download',
          details: {
            documentId: document.id,
            documentTitle: document.title,
            downloadUrl: document.downloadUrl,
            timestamp: new Date().toISOString()
          }
        });
      }
    } catch (error) {
      console.error('Failed to log document download:', error);
    }
  };

  if (!document) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[95vh] w-[95vw]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              {document.title}
            </div>
            <div className="flex items-center space-x-2">
              {/* Page Navigation */}
              {document.pageCount && document.pageCount > 1 && (
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center space-x-1">
                    <input
                      type="number"
                      value={currentPage}
                      onChange={(e) =>
                        handlePageChange(parseInt(e.target.value) || 1)
                      }
                      className="w-16 px-2 py-1 text-center border rounded text-sm"
                      min="1"
                      max={document.pageCount}
                    />
                    <span className="text-sm text-slate-500">
                      of {document.pageCount}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= document.pageCount}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* Download Button */}
              <Button variant="outline" size="sm" asChild>
                <a
                  href={getProxyDownloadUrl(document.downloadUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleDownload}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </a>
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* PDF Viewer */}
        <div
          className="relative bg-gray-100 rounded-lg overflow-hidden"
          style={{ height: "75vh" }}
        >
          {isLoading && (
            <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-slate-600">Loading document...</p>
              </div>
            </div>
          )}

          {document.downloadUrl ? (
            <iframe
              src={`${getProxyDownloadUrl(document.downloadUrl)}#page=${currentPage}&view=FitH&toolbar=0&navpanes=0`}
              className="w-full h-full border-0"
              title={`${document.title} - Page ${currentPage}`}
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                console.error("Failed to load PDF:", document.downloadUrl);
              }}
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-slate-50">
              <div className="text-center">
                <FileText className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600 font-medium">
                  Document not available for preview
                </p>
                <p className="text-sm text-slate-500 mt-2">
                  This document doesn't have a valid download URL
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Document Info */}
        <div className="flex items-center justify-between text-sm text-slate-500 pt-2 border-t">
          <div>
            {document.receivedAt && (
              <span>
                Received: {new Date(document.receivedAt).toLocaleDateString()}
              </span>
            )}
          </div>
          <div>
            {document.upload?.file_size && (
              <span>{Math.round(document.upload.file_size / 1024)} KB</span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentPreviewDialog;
