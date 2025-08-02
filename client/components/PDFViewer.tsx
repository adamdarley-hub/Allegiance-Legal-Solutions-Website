import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut, FileText } from 'lucide-react';

interface Document {
  id: string;
  title: string;
  downloadUrl: string;
  pageCount?: number;
  receivedAt?: string;
  upload?: any;
}

interface PDFViewerProps {
  documents: Document[];
  getProxyDownloadUrl: (url: string) => string;
}

const PDFViewer: React.FC<PDFViewerProps> = ({ documents, getProxyDownloadUrl }) => {
  const [selectedDocument, setSelectedDocument] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [isLoading, setIsLoading] = useState(false);

  // Filter documents with valid URLs and group them by filename
  const validDocuments = documents.filter(doc => doc.downloadUrl && doc.downloadUrl.trim() !== '');

  const groupedDocuments = validDocuments.reduce((groups, doc) => {
    const baseFilename = doc.title.replace(/\.(pdf|PDF)$/, '');
    if (!groups[baseFilename]) {
      groups[baseFilename] = [];
    }
    groups[baseFilename].push(doc);
    return groups;
  }, {} as Record<string, Document[]>);

  const documentOptions = Object.keys(groupedDocuments);
  const currentDocumentGroup = selectedDocument ? groupedDocuments[selectedDocument] : [];
  const currentDocument = currentDocumentGroup[0]; // For now, use the first document in group

  // Set initial document selection
  useEffect(() => {
    if (documentOptions.length > 0 && !selectedDocument) {
      setSelectedDocument(documentOptions[0]);
    }
  }, [documentOptions, selectedDocument]);

  const handleDocumentChange = (docName: string) => {
    setSelectedDocument(docName);
    setCurrentPage(1);
    setIsLoading(true);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= (currentDocument?.pageCount || 1)) {
      setCurrentPage(page);
    }
  };

  const handleZoomChange = (newZoom: number) => {
    setZoom(Math.max(25, Math.min(200, newZoom)));
  };

  if (validDocuments.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-600">No documents available to preview</p>
        {documents.length > 0 && (
          <p className="text-sm text-slate-500 mt-2">
            {documents.length} document{documents.length > 1 ? 's' : ''} found but {documents.length > 1 ? 'none have' : 'it has no'} valid download URLs
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Document Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-slate-700">Document:</label>
                <Select value={selectedDocument} onValueChange={handleDocumentChange}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Select a document" />
                  </SelectTrigger>
                  <SelectContent>
                    {documentOptions.map((docName) => (
                      <SelectItem key={docName} value={docName}>
                        <div className="flex items-center">
                          <FileText className="h-4 w-4 mr-2 text-blue-600" />
                          {docName}
                          {groupedDocuments[docName].length > 1 && (
                            <span className="ml-2 text-xs text-slate-500">
                              ({groupedDocuments[docName].length} files)
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {currentDocument && (
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium text-slate-700">Page:</label>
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
                      onChange={(e) => handlePageChange(parseInt(e.target.value) || 1)}
                      className="w-16 px-2 py-1 text-center border rounded text-sm"
                      min="1"
                      max={currentDocument.pageCount || 1}
                    />
                    <span className="text-sm text-slate-500">
                      of {currentDocument.pageCount || 1}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= (currentDocument.pageCount || 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleZoomChange(zoom - 25)}
                  disabled={zoom <= 25}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-sm text-slate-700 min-w-[50px] text-center">
                  {zoom}%
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleZoomChange(zoom + 25)}
                  disabled={zoom >= 200}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>

              {currentDocument && (
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={getProxyDownloadUrl(currentDocument.downloadUrl)}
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
        </CardContent>
      </Card>

      {/* PDF Viewer */}
      {currentDocument && (
        <Card>
          <CardContent className="p-0">
            <div className="relative bg-slate-100 min-h-[600px] rounded-lg overflow-hidden">
              {isLoading && (
                <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-sm text-slate-600">Loading document...</p>
                  </div>
                </div>
              )}
              
              {currentDocument.downloadUrl ? (
                <iframe
                  src={`${getProxyDownloadUrl(currentDocument.downloadUrl)}#page=${currentPage}&zoom=${zoom}`}
                  className="w-full h-[800px] border-0"
                  title={`${selectedDocument} - Page ${currentPage}`}
                  onLoad={() => setIsLoading(false)}
                  onError={() => {
                    setIsLoading(false);
                    console.error('Failed to load PDF:', currentDocument.downloadUrl);
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-[800px] bg-slate-50">
                  <div className="text-center">
                    <FileText className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-600 font-medium">Document not available for preview</p>
                    <p className="text-sm text-slate-500 mt-2">This document doesn't have a valid download URL</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Document List */}
      {currentDocumentGroup.length > 1 && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium text-slate-900 mb-3">Related Documents</h4>
            <div className="space-y-2">
              {currentDocumentGroup.map((doc, index) => (
                <div key={doc.id} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${index === 0 ? 'bg-blue-600' : 'bg-slate-400'}`} />
                    <span className="text-sm font-medium">{doc.title}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {doc.pageCount && (
                      <span className="text-xs text-slate-500">{doc.pageCount} pages</span>
                    )}
                    <Button variant="ghost" size="sm" asChild>
                      <a
                        href={getProxyDownloadUrl(doc.downloadUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="h-3 w-3" />
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PDFViewer;
