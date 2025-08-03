import React, { memo, useMemo, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import { Button } from './ui/button';
import { FileText, Download, Eye, FileImage, FileSpreadsheet, Presentation } from 'lucide-react';

interface DocumentItemProps {
  document: any;
  index: number;
  style: React.CSSProperties;
  getProxyDownloadUrl: (url: string) => string | null;
  getFileType: (url: string, name?: string) => string;
  onPreview: (document: any) => void;
}

const DocumentItem = memo(({ document, index, style, getProxyDownloadUrl, getFileType, onPreview }: DocumentItemProps) => {
  const documentUrl = document.upload?.links?.download_url || document.external_url;
  const fileName = document.title || document.name || `Document ${index + 1}`;
  const fileType = getFileType(documentUrl || '', fileName);

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <FileText className="h-8 w-8 text-red-600" />;
      case 'image':
        return <FileImage className="h-8 w-8 text-blue-600" />;
      case 'excel':
        return <FileSpreadsheet className="h-8 w-8 text-green-600" />;
      case 'powerpoint':
        return <Presentation className="h-8 w-8 text-orange-600" />;
      default:
        return <FileText className="h-8 w-8 text-slate-600" />;
    }
  };

  return (
    <div style={style}>
      <div className="flex items-center justify-between p-4 border rounded-lg mx-2 my-1 hover:bg-slate-50">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          {getFileIcon(fileType)}
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{fileName}</p>
            <p className="text-sm text-slate-500">
              {document.upload?.page_count > 0 && `${document.upload.page_count} pages • `}
              {document.size && `${(document.size / 1024 / 1024).toFixed(1)} MB • `}
              Received: {document.received_at 
                ? new Date(document.received_at).toLocaleDateString()
                : "N/A"}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPreview(document)}
            className="px-2"
          >
            <Eye className="h-4 w-4" />
          </Button>
          {documentUrl && (
            <Button variant="outline" size="sm" asChild className="px-2">
              <a
                href={getProxyDownloadUrl(documentUrl)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="h-4 w-4" />
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
});
DocumentItem.displayName = 'DocumentItem';

interface VirtualizedDocumentsProps {
  documents: any[];
  getProxyDownloadUrl: (url: string) => string | null;
  getFileType: (url: string, name?: string) => string;
  onPreviewDocument: (document: any) => void;
}

const VirtualizedDocuments = memo(({ 
  documents, 
  getProxyDownloadUrl, 
  getFileType, 
  onPreviewDocument 
}: VirtualizedDocumentsProps) => {
  const Row = useCallback(({ index, style }: { index: number; style: React.CSSProperties }) => {
    const document = documents[index];
    
    return (
      <DocumentItem
        document={document}
        index={index}
        style={style}
        getProxyDownloadUrl={getProxyDownloadUrl}
        getFileType={getFileType}
        onPreview={onPreviewDocument}
      />
    );
  }, [documents, getProxyDownloadUrl, getFileType, onPreviewDocument]);

  if (!documents || documents.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-600">No documents available</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <List
        height={Math.min(documents.length * 80, 400)} // Max height of 400px
        itemCount={documents.length}
        itemSize={80} // Fixed height per document item
        overscanCount={3}
        width="100%"
      >
        {Row}
      </List>
    </div>
  );
});

VirtualizedDocuments.displayName = 'VirtualizedDocuments';

export default VirtualizedDocuments;
