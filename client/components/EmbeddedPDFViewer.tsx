import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, Download, FileText } from "lucide-react";

interface Document {
  id: string;
  title: string;
  downloadUrl: string;
  pageCount?: number;
  receivedAt?: string;
  upload?: any;
  type: string;
}

interface EmbeddedPDFViewerProps {
  documents: Document[];
  getProxyDownloadUrl: (url: string) => string;
  selectedDocumentId?: string;
  onDocumentSelect?: (docId: string) => void;
}

const EmbeddedPDFViewer: React.FC<EmbeddedPDFViewerProps> = ({
  documents,
  getProxyDownloadUrl,
  selectedDocumentId,
  onDocumentSelect,
}) => {
  const [selectedDocId, setSelectedDocId] = useState(
    selectedDocumentId || (documents.length > 0 ? documents[0].id : ""),
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const selectedDoc = documents.find((doc) => doc.id === selectedDocId);

  // Update selected document when prop changes
  useEffect(() => {
    if (selectedDocumentId && selectedDocumentId !== selectedDocId) {
      setSelectedDocId(selectedDocumentId);
    }
  }, [selectedDocumentId, selectedDocId]);

  // Reset page when document changes
  useEffect(() => {
    if (selectedDoc) {
      setCurrentPage(1);
      setIsLoading(true);
    }
  }, [selectedDoc]);

  const handleDocumentChange = (docId: string) => {
    setSelectedDocId(docId);
    onDocumentSelect?.(docId);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= (selectedDoc?.pageCount || 1)) {
      setCurrentPage(page);
    }
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-600">No documents available to preview</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Document Controls */}
      <div className="bg-white border rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-slate-700">
                Document
              </label>
              <select
                value={selectedDocId}
                onChange={(e) => handleDocumentChange(e.target.value)}
                className="border rounded px-3 py-1 text-sm min-w-[300px]"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>

            {selectedDoc &&
              selectedDoc.pageCount &&
              selectedDoc.pageCount > 1 && (
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium text-slate-700">
                    Page
                  </label>
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <input
                      type="number"
                      value={currentPage}
                      onChange={(e) =>
                        handlePageChange(parseInt(e.target.value) || 1)
                      }
                      className="w-16 px-2 py-1 text-center border rounded text-sm"
                      min="1"
                      max={selectedDoc.pageCount}
                    />
                    <span className="text-sm text-slate-500">
                      of {selectedDoc.pageCount}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= selectedDoc.pageCount}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
          </div>

          <div className="flex items-center space-x-2">
            {selectedDoc && (
              <Button variant="outline" size="sm" asChild>
                <a
                  href={getProxyDownloadUrl(selectedDoc.downloadUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* PDF Viewer */}
      {selectedDoc && (
        <div className="bg-white border rounded-lg overflow-hidden">
          <div className="relative bg-gray-100 min-h-[700px]">
            {isLoading && (
              <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm text-slate-600">Loading document...</p>
                </div>
              </div>
            )}

            {selectedDoc.downloadUrl ? (
              <iframe
                src={`${getProxyDownloadUrl(selectedDoc.downloadUrl)}#page=${currentPage}&view=FitH&toolbar=0&navpanes=0`}
                className="w-full h-[700px] border-0"
                title={`${selectedDoc.title} - Page ${currentPage}`}
                onLoad={() => setIsLoading(false)}
                onError={() => {
                  setIsLoading(false);
                  console.error("Failed to load PDF:", selectedDoc.downloadUrl);
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[700px] bg-slate-50">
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
        </div>
      )}
    </div>
  );
};

export default EmbeddedPDFViewer;
