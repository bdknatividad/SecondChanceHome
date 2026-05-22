import React, { useState, useRef, useMemo } from 'react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Textarea } from '@/app/components/ui/textarea';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/app/components/ui/alert-dialog';
import { Upload, X, CheckCircle, FileText, Image, FileSpreadsheet, File, Lock, AlertTriangle } from 'lucide-react';
import { useData, DocumentWithApproval } from '../state/DataContext';
import { useAuth } from '../state/AuthContext';
import { formatShortDate } from '@/utils/dateFormatter';

const CASE_PHASES = [
  'Admission', 'Orientation', 'Observation', 'Rehabilitation',
  'Pre-integration', 'Reintegration', 'Termination',
];

const PHASE_REQUIREMENTS: Record<string, { requiredDocuments: string[]; requiredTasks: string[] }> = {
  Admission:        { requiredDocuments: ['Admission Slip','Intake Baseline Data','Birth Certificate','Court Commitment Order'], requiredTasks: [] },
  Orientation:      { requiredDocuments: ['Kasunduan (Behavioral Agreement)','Child Needs Assessment Form'], requiredTasks: [] },
  Observation:      { requiredDocuments: [], requiredTasks: [] },
  Rehabilitation:   { requiredDocuments: ['CANS Assessment Report','Individual Treatment Plan (ITP)','Psychological Assessment Report','Health Record Form'], requiredTasks: [] },
  'Pre-integration':{ requiredDocuments: ['Progress Report','Updated Psychological Assessment','Family Assessment Report','Reintegration Plan'], requiredTasks: [] },
  Reintegration:    { requiredDocuments: ['Discharge Summary','After-Care Plan','Home Visit Report'], requiredTasks: [] },
  Termination:      { requiredDocuments: ['Terminal Report','Case Closure Summary'], requiredTasks: [] },
};

const DOCUMENT_ROLE_PERMISSIONS: Record<string, string[]> = {
  'Psychological Assessment Report':  ['psychologist','centerhead'],
  'CANS Assessment Report':           ['psychologist','centerhead'],
  'Updated Psychological Assessment': ['psychologist','centerhead'],
  'Health Record Form':               ['nurse','centerhead'],
  'Court Commitment Order':           ['socialworker','centerhead'],
  'Family Assessment Report':         ['socialworker','centerhead'],
  'Home Visit Report':                ['socialworker','centerhead'],
  'Reintegration Plan':               ['socialworker','psychologist','centerhead'],
  'Individual Treatment Plan (ITP)':  ['socialworker','psychologist','centerhead'],
  'Discharge Summary':                ['socialworker','centerhead'],
  'After-Care Plan':                  ['socialworker','psychologist','centerhead'],
  'Progress Report':                  ['socialworker','psychologist','nurse','educator','centerhead'],
  'Admission Slip':                   ['socialworker','centerhead'],
  'Intake Baseline Data':             ['socialworker','centerhead'],
  'Birth Certificate':                ['socialworker','centerhead'],
  'Kasunduan (Behavioral Agreement)': ['socialworker','centerhead'],
  'Child Needs Assessment Form':      ['socialworker','psychologist','centerhead'],
  'Terminal Report':                  ['socialworker','centerhead'],
  'Case Closure Summary':             ['socialworker','centerhead'],
};

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['pdf'].includes(ext || '')) return <FileText className="w-5 h-5 text-red-500" />;
  if (['jpg', 'jpeg', 'png', 'gif'].includes(ext || '')) return <Image className="w-5 h-5 text-blue-500" />;
  if (['doc', 'docx'].includes(ext || '')) return <FileText className="w-5 h-5 text-blue-700" />;
  if (['xls', 'xlsx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-green-600" />;
  return <File className="w-5 h-5 text-gray-500" />;
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

interface DocListProps {
  docs: DocumentWithApproval[];
  children: { id: string; name: string }[];
  canApprove: boolean;
  onApprove: (doc: DocumentWithApproval) => void;
  onReject: (doc: DocumentWithApproval) => void;
  onView: (doc: DocumentWithApproval) => void;
  onDelete: (doc: DocumentWithApproval) => void;
  getStatusBadge: (status: string) => React.ReactNode;
  getFileIcon: (name: string) => React.ReactNode;
  formatFileSize: (bytes: number) => string;
  emptyMessage?: string;
}

function DocumentList({ docs, children, canApprove, onApprove, onReject, onView, onDelete, getStatusBadge, getFileIcon, formatFileSize, emptyMessage }: DocListProps) {
  if (docs.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">{emptyMessage || 'No documents found. Upload your first document.'}</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {docs.map((doc) => {
        const resident = children.find(c => c.id === doc.residentId);
        return (
          <Card key={doc.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="p-2 bg-gray-50 rounded-lg shrink-0">{getFileIcon(doc.fileName || '')}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-[#2F3E46] truncate">{doc.title}</h3>
                      {getStatusBadge(doc.status)}
                      {doc.phase && (
                        <Badge variant="outline" className="text-[10px] text-gray-500 border-gray-300">{doc.phase}</Badge>
                      )}
                    </div>
                    {doc.description && <p className="text-sm text-gray-600 mb-1">{doc.description}</p>}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span><strong>Resident:</strong> {resident?.name || 'Unknown'}</span>
                      <span><strong>File:</strong> {doc.fileName} ({formatFileSize(doc.fileSize || 0)})</span>
                      {doc.uploadedAt && <span><strong>Uploaded:</strong> {new Date(doc.uploadedAt).toLocaleDateString()}</span>}
                      {doc.uploadedBy && <span><strong>By:</strong> {doc.uploadedBy}</span>}
                    </div>
                    {doc.status === 'Approved' && doc.approvedBy && (
                      <p className="text-xs text-green-600 mt-1">✓ Approved by {doc.approvedBy} on {new Date(doc.approvedAt || '').toLocaleDateString()}</p>
                    )}
                    {doc.status === 'Rejected' && doc.rejectionReason && (
                      <p className="text-xs text-red-600 mt-1">✗ Rejected: {doc.rejectionReason}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => onView(doc)}>View</Button>
                  {canApprove && doc.status === 'Submitted' && (
                    <>
                      <Button variant="outline" size="sm" className="text-green-600 border-green-200 hover:bg-green-50" onClick={() => onApprove(doc)}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                      </Button>
                      <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => onReject(doc)}>
                        <X className="w-3.5 h-3.5 mr-1" /> Reject
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" className="text-red-500" onClick={() => onDelete(doc)}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function DocumentUpload() {
  const { documents, addDocument, updateDocument, deleteDocument, children } = useData();
  const { user } = useAuth();

  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<DocumentWithApproval | null>(null);
  const [documentToDelete, setDocumentToDelete] = useState<DocumentWithApproval | null>(null);

  const [filterResident, setFilterResident] = useState('all');
  const [uploadResidentId, setUploadResidentId] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectTarget, setRejectTarget] = useState<DocumentWithApproval | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derived: resident's current phase and allowed docs for the logged-in role
  const uploadResident = useMemo(
    () => children.find(c => c.id === uploadResidentId) || null,
    [children, uploadResidentId]
  );
  const residentPhase = uploadResident?.casePhase || '';
  const residentPhaseIndex = CASE_PHASES.indexOf(residentPhase);
  const userRole = (user?.role || '').toLowerCase();

  const allowedDocuments = useMemo(() => {
    if (!residentPhase) return [];
    const result: { doc: string; phase: string }[] = [];
    // Collect docs from current phase and all previous phases
    for (let i = 0; i <= residentPhaseIndex; i++) {
      const phase = CASE_PHASES[i];
      const req = PHASE_REQUIREMENTS[phase];
      if (!req) continue;
      for (const doc of req.requiredDocuments) {
        const allowedRoles = DOCUMENT_ROLE_PERMISSIONS[doc];
        if (!allowedRoles || allowedRoles.includes(userRole)) {
          if (!result.find(r => r.doc === doc)) {
            result.push({ doc, phase });
          }
        }
      }
    }
    return result;
  }, [residentPhase, residentPhaseIndex, userRole]);
  
  const filteredDocuments = filterResident && filterResident !== 'all'
    ? documents.filter(d => d.residentId === filterResident)
    : documents;
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB');
        return;
      }
      setSelectedFile(file);
      if (!documentTitle) {
        setDocumentTitle(file.name.split('.')[0]);
      }
    }
  };
  
  const handleUpload = async () => {
    setUploadError('');
    if (!selectedFile || !uploadResidentId || !documentTitle) {
      setUploadError('Please select a resident, document type, and file.');
      return;
    }
    if (!residentPhase) {
      setUploadError('Selected resident has no active phase.');
      return;
    }
    // Determine phase for this document
    const docEntry = allowedDocuments.find(a => a.doc === documentTitle);
    const docPhase = docEntry?.phase || residentPhase;

    setIsUploading(true);
    setUploadProgress(0);

    const progressInterval = setInterval(() => {
      setUploadProgress(prev => Math.min(prev + 10, 90));
    }, 200);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const newDocument: Omit<DocumentWithApproval, 'id'> = {
          residentId: uploadResidentId,
          residentName: uploadResident?.name || '',
          category: docEntry?.phase ? `${docEntry.phase} - Required` : 'General',
          title: documentTitle,
          phase: docPhase,
          description: description || undefined,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          fileData: base64Data,
          fileType: selectedFile.type,
          status: 'Submitted',
          uploaderRole: userRole,
          uploadedBy: user?.username || 'System',
          uploadedAt: new Date().toISOString(),
        };
        try {
          await addDocument(newDocument);
          clearInterval(progressInterval);
          setUploadProgress(100);
          setTimeout(() => { setIsUploading(false); setIsUploadDialogOpen(false); resetForm(); }, 500);
        } catch (err: any) {
          clearInterval(progressInterval);
          setIsUploading(false);
          setUploadError(err.message || 'Upload failed.');
        }
      };
      reader.readAsDataURL(selectedFile);
    } catch {
      clearInterval(progressInterval);
      setIsUploading(false);
      setUploadError('Failed to read file.');
    }
  };
  
  const resetForm = () => {
    setUploadResidentId('');
    setDocumentTitle('');
    setDescription('');
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const handleApprove = async (document: DocumentWithApproval) => {
    await updateDocument(document.id, {
      status: 'Approved',
      approvedBy: user?.username,
      approvedAt: new Date().toISOString(),
    });
  };
  
  const handleReject = async () => {
    if (!rejectTarget) return;
    await updateDocument(rejectTarget.id, {
      status: 'Rejected',
      rejectionReason: rejectReason || 'No reason provided',
      reviewedBy: user?.username,
      reviewedAt: new Date().toISOString(),
    });
    setIsRejectDialogOpen(false);
    setRejectReason('');
    setRejectTarget(null);
  };

  const openRejectDialog = (doc: DocumentWithApproval) => {
    setRejectTarget(doc);
    setRejectReason('');
    setIsRejectDialogOpen(true);
  };
  
  const handleDelete = async () => {
    if (!documentToDelete) return;
    await deleteDocument(documentToDelete.id);
    setIsDeleteDialogOpen(false);
    setDocumentToDelete(null);
  };
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case 'Rejected':
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      case 'Under Review':
        return <Badge className="bg-yellow-100 text-yellow-800">Under Review</Badge>;
      case 'Submitted':
        return <Badge className="bg-blue-100 text-blue-800">Submitted</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">Draft</Badge>;
    }
  };
  
  const canApprove = user?.role === 'centerhead' || user?.role === 'admin';
  const pendingDocs = documents.filter(d => d.status === 'Submitted');
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#2F3E46]">Document Management</h2>
          <p className="text-gray-600">Upload, review, and manage resident documents</p>
        </div>
        <Button className="flex items-center gap-2 bg-[#2F3E46]" onClick={() => setIsUploadDialogOpen(true)}>
          <Upload className="w-4 h-4" />
          <span>Upload Document</span>
        </Button>
      </div>
      
      {/* Pending review alert for Center Head */}
      {canApprove && pendingDocs.length > 0 && (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-800">
          <CheckCircle className="w-4 h-4 shrink-0 text-blue-500" />
          <span><strong>{pendingDocs.length} document{pendingDocs.length > 1 ? 's' : ''}</strong> awaiting your review and approval.</span>
        </div>
      )}

      <Tabs defaultValue={canApprove && pendingDocs.length > 0 ? 'pending' : 'all'}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="all">All Documents ({filteredDocuments.length})</TabsTrigger>
            {canApprove && (
              <TabsTrigger value="pending" className="relative">
                Pending Review
                {pendingDocs.length > 0 && (
                  <span className="ml-1.5 bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingDocs.length}</span>
                )}
              </TabsTrigger>
            )}
          </TabsList>

          {/* Resident filter */}
          <Select value={filterResident} onValueChange={setFilterResident}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Residents" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Residents</SelectItem>
              {children.map((child) => (
                <SelectItem key={child.id} value={child.id}>{child.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* All Documents tab */}
        <TabsContent value="all" className="mt-4">
          <DocumentList
            docs={filteredDocuments}
            children={children}
            canApprove={canApprove}
            onApprove={handleApprove}
            onReject={openRejectDialog}
            onView={(doc) => { setSelectedDocument(doc); setIsViewDialogOpen(true); }}
            onDelete={(doc) => { setDocumentToDelete(doc); setIsDeleteDialogOpen(true); }}
            getStatusBadge={getStatusBadge}
            getFileIcon={getFileIcon}
            formatFileSize={formatFileSize}
          />
        </TabsContent>

        {/* Pending Review tab (Center Head only) */}
        {canApprove && (
          <TabsContent value="pending" className="mt-4">
            <DocumentList
              docs={pendingDocs.filter(d => filterResident === 'all' || d.residentId === filterResident)}
              children={children}
              canApprove={canApprove}
              onApprove={handleApprove}
              onReject={openRejectDialog}
              onView={(doc) => { setSelectedDocument(doc); setIsViewDialogOpen(true); }}
              onDelete={(doc) => { setDocumentToDelete(doc); setIsDeleteDialogOpen(true); }}
              getStatusBadge={getStatusBadge}
              getFileIcon={getFileIcon}
              formatFileSize={formatFileSize}
              emptyMessage="No documents pending review."
            />
          </TabsContent>
        )}
      </Tabs>
      
      {/* Upload Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">

            {/* Resident selector */}
            <div className="space-y-2">
              <Label>Resident *</Label>
              <Select value={uploadResidentId} onValueChange={v => { setUploadResidentId(v); setDocumentTitle(''); }}>
                <SelectTrigger><SelectValue placeholder="Select resident" /></SelectTrigger>
                <SelectContent>
                  {children.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Phase info */}
            {uploadResident && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-800">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Resident is in <strong>{residentPhase}</strong> phase. You can upload documents for this phase and earlier phases.</span>
              </div>
            )}

            {/* Document type — filtered by phase + role */}
            <div className="space-y-2">
              <Label>Document Type *</Label>
              {!uploadResidentId ? (
                <p className="text-xs text-gray-400 italic">Select a resident first to see allowed document types.</p>
              ) : allowedDocuments.length === 0 ? (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-700">
                  <Lock className="w-3.5 h-3.5" />
                  <span>No documents are allowed for your role in the current phase ({residentPhase}).</span>
                </div>
              ) : (
                <Select value={documentTitle} onValueChange={setDocumentTitle}>
                  <SelectTrigger><SelectValue placeholder="Select document type" /></SelectTrigger>
                  <SelectContent>
                    {allowedDocuments.map(({ doc, phase }) => (
                      <SelectItem key={doc} value={doc}>
                        <span>{doc}</span>
                        <span className="ml-2 text-[10px] text-gray-400">({phase})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief description of the document"
              />
            </div>

            <div className="space-y-2">
              <Label>File * (Max 10MB)</Label>
              <Input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx"
              />
              {selectedFile && (
                <p className="text-sm text-gray-600">Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})</p>
              )}
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {uploadError}
              </div>
            )}

            {isUploading && (
              <div className="space-y-2">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2F3E46] transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                </div>
                <p className="text-sm text-gray-600 text-center">{uploadProgress}% uploaded</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsUploadDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button
              onClick={handleUpload}
              className="bg-[#2F3E46]"
              disabled={isUploading || !selectedFile || !uploadResidentId || !documentTitle}
            >
              {isUploading ? 'Uploading...' : 'Upload Document'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* View Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Document Details</DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-4">
                {getFileIcon(selectedDocument.fileName || '')}
                <div>
                  <h3 className="font-semibold text-lg">{selectedDocument.title}</h3>
                  {getStatusBadge(selectedDocument.status)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Resident</p>
                  <p className="font-medium">{children.find(c => c.id === selectedDocument.residentId)?.name || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-gray-500">Category</p>
                  <p className="font-medium">{selectedDocument.category}</p>
                </div>
                <div>
                  <p className="text-gray-500">File Name</p>
                  <p className="font-medium">{selectedDocument.fileName}</p>
                </div>
                <div>
                  <p className="text-gray-500">File Size</p>
                  <p className="font-medium">{formatFileSize(selectedDocument.fileSize || 0)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Uploaded By</p>
                  <p className="font-medium">{selectedDocument.uploadedBy}</p>
                </div>
                <div>
                  <p className="text-gray-500">Upload Date</p>
                  <p className="font-medium">{new Date(selectedDocument.uploadedAt || '').toLocaleString()}</p>
                </div>
              </div>
              {selectedDocument.description && (
                <div>
                  <p className="text-gray-500 text-sm mb-1">Description</p>
                  <p className="text-sm">{selectedDocument.description}</p>
                </div>
              )}
              {selectedDocument.fileData && (
                <div className="border rounded-lg p-4 bg-gray-50">
                  <p className="text-sm text-gray-500 mb-2">Preview</p>
                  {selectedDocument.fileType?.startsWith('image/') ? (
                    <img 
                      src={selectedDocument.fileData} 
                      alt={selectedDocument.title}
                      className="max-w-full max-h-96 object-contain"
                    />
                  ) : selectedDocument.fileType === 'application/pdf' ? (
                    <iframe 
                      src={selectedDocument.fileData}
                      className="w-full h-96"
                      title={selectedDocument.title}
                    />
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-gray-500 mb-4">Preview not available for this file type</p>
                      <a 
                        href={selectedDocument.fileData}
                        download={selectedDocument.fileName}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[#2F3E46] text-white rounded-lg hover:bg-[#263440]"
                      >
                        <Upload className="w-4 h-4" />
                        Download File
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Close
            </Button>
            {selectedDocument?.fileData && (
              <a 
                href={selectedDocument.fileData}
                download={selectedDocument.fileName}
                className="inline-flex"
              >
                <Button className="bg-[#2F3E46]">
                  <Upload className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Reject Reason Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <X className="w-4 h-4" /> Reject Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {rejectTarget && (
              <p className="text-sm text-gray-700">
                Rejecting: <strong>{rejectTarget.title}</strong>
                {rejectTarget.uploadedBy && <span className="text-gray-500"> — uploaded by {rejectTarget.uploadedBy}</span>}
              </p>
            )}
            <div className="space-y-1">
              <Label className="text-xs">Reason for rejection *</Label>
              <Textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="e.g. Incomplete information, wrong document format, missing signature..."
                rows={3}
                className="text-sm"
              />
              <p className="text-xs text-gray-400">This reason will be visible to the uploader.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleReject}
              disabled={!rejectReason.trim()}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
