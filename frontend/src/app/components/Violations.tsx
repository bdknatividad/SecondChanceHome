import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/app/components/ui/alert-dialog';
import { Search, Plus, Eye, Edit, Trash2, ShieldAlert, AlertTriangle, AlertCircle, User } from 'lucide-react';
import { useData, Violation } from '../state/DataContext';
import { useAuth } from '../state/AuthContext';
import { formatShortDate } from '@/utils/dateFormatter';
import { request } from '@/services/api';

const VIOLATION_TYPES = [
  'Fighting / Assault',
  'Theft / Stealing',
  'Drug / Substance Use',
  'Escape / Runaway',
  'Disrespect / Defiance',
  'Property Damage',
  'Bullying',
  'Insubordination',
  'Curfew Violation',
  'Other',
];

const SEVERITY_OPTIONS = [
  { value: 'Minor', label: 'Minor (1 point)', points: 1 },
  { value: 'Major', label: 'Major (3 points)', points: 3 },
  { value: 'Critical', label: 'Critical (5 points)', points: 5 },
];

export function Violations() {
  const navigate = useNavigate();
  const { children, staff, violations, addViolation, updateViolation, deleteViolation, refreshData } = useData();
  const { user } = useAuth();
  const isPsychologist = user?.role === 'psychologist';
  const isCenterHead = user?.role === 'centerhead';

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);

  const [selectedViolation, setSelectedViolation] = useState<Violation | null>(null);
  const [violationToDelete, setViolationToDelete] = useState<Violation | null>(null);

  const [witnessesOther, setWitnessesOther] = useState('');
  const [reportedByOther, setReportedByOther] = useState('');
  const [reviewForm, setReviewForm] = useState({ severity: 'Minor' as 'Minor' | 'Major' | 'Critical', actionTaken: '', status: 'Reviewed' as string });

  const staffNames = staff.filter(s => s.status === 'Active').map(s => s.name);

  const defaultReportedBy = user?.username || '';

  const [formData, setFormData] = useState({
    residentId: '',
    date: new Date().toISOString().split('T')[0],
    type: '',
    description: '',
    severity: 'Minor' as 'Minor' | 'Major' | 'Critical',
    points: 1,
    location: '',
    witnesses: '',
    reportedBy: defaultReportedBy,
    actionTaken: '',
    status: 'Pending Review' as 'Pending Review' | 'Under Investigation' | 'Reviewed' | 'Resolved' | 'Escalated',
    requiresAssessment: true,
    assessmentTriggered: false,
  });

  const filteredViolations = violations.filter((v) => {
    const resident = children.find((c) => c.id === v.residentId);
    const residentName = resident?.name || '';
    const matchesSearch = 
      residentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || v.status === filterStatus;
    const matchesSeverity = filterSeverity === 'all' || v.severity === filterSeverity;
    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const handleSeverityChange = (severity: 'Minor' | 'Major' | 'Critical') => {
    const points = SEVERITY_OPTIONS.find((s) => s.value === severity)?.points || 1;
    setFormData((prev) => ({ ...prev, severity, points }));
  };

  const resetForm = () => {
    setFormData({
      residentId: '',
      date: new Date().toISOString().split('T')[0],
      type: '',
      description: '',
      severity: 'Minor',
      points: 1,
      location: '',
      witnesses: '',
      reportedBy: user?.username || '',
      actionTaken: '',
      status: 'Pending Review',
      requiresAssessment: true,
      assessmentTriggered: false,
    });
    setWitnessesOther('');
    setReportedByOther('');
  };

  const handleSubmit = async () => {
    if (!formData.residentId || !formData.type) return;
    const payload = {
      ...formData,
      reportedBy: formData.reportedBy === 'Others' ? reportedByOther : formData.reportedBy,
      witnesses: formData.witnesses === 'Others' ? witnessesOther : formData.witnesses,
      status: 'Pending Review' as const,
    };
    const result = await addViolation(payload);
    setIsAddDialogOpen(false);
    if (result) {
      setTimeout(() => refreshData(), 500);
    }
    resetForm();
  };

  const handleReview = async () => {
    if (!selectedViolation) return;
    try {
      await request(`/violations/${selectedViolation.id}/review`, {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setIsReviewDialogOpen(false);
      setSelectedViolation(null);
      setTimeout(() => refreshData(), 300);
    } catch { /* ignore */ }
  };

  const handleUpdate = async () => {
    if (!selectedViolation) return;
    await updateViolation(selectedViolation.id, formData);
    setIsEditDialogOpen(false);
    setSelectedViolation(null);
  };

  const handleDelete = async () => {
    if (!violationToDelete) return;
    await deleteViolation(violationToDelete.id);
    setIsDeleteDialogOpen(false);
    setViolationToDelete(null);
  };

  const openViewDialog = (violation: Violation) => {
    setSelectedViolation(violation);
    setIsViewDialogOpen(true);
  };

  const openEditDialog = (violation: Violation) => {
    setSelectedViolation(violation);
    setFormData({
      residentId: violation.residentId,
      date: violation.date,
      type: violation.type,
      description: violation.description || '',
      severity: violation.severity,
      points: violation.points,
      location: violation.location || '',
      witnesses: violation.witnesses || '',
      reportedBy: violation.reportedBy || '',
      actionTaken: violation.actionTaken || '',
      status: violation.status,
      requiresAssessment: violation.requiresAssessment,
      assessmentTriggered: violation.assessmentTriggered,
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (violation: Violation) => {
    setViolationToDelete(violation);
    setIsDeleteDialogOpen(true);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'Major': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return 'bg-green-100 text-green-800';
      case 'Reviewed': return 'bg-purple-100 text-purple-800';
      case 'Under Investigation': return 'bg-blue-100 text-blue-800';
      case 'Escalated': return 'bg-red-100 text-red-800';
      case 'Pending Review': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getViolationPointsForResident = (residentId: string) => {
    return violations
      .filter((v) => v.residentId === residentId && v.status !== 'Resolved')
      .reduce((sum, v) => sum + v.points, 0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#2F3E46]">Violation Records</h2>
          <p className="text-gray-600">Track resident infractions and behavioral incidents</p>
        </div>
        <Button className="flex items-center gap-2 bg-[#2F3E46]" onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Log Violation</span>
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-8 h-8 text-red-500" />
              <div>
                <p className="text-sm text-gray-500">Total Violations</p>
                <p className="text-2xl font-bold">{violations.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-orange-500" />
              <div>
                <p className="text-sm text-gray-500">Pending Review</p>
                <p className="text-2xl font-bold">{violations.filter((v) => v.status === 'Pending Review').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-yellow-500" />
              <div>
                <p className="text-sm text-gray-500">Under Investigation</p>
                <p className="text-2xl font-bold">{violations.filter((v) => v.status === 'Under Investigation').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <User className="w-8 h-8 text-blue-500" />
              <div>
                <p className="text-sm text-gray-500">Residents with Violations</p>
                <p className="text-2xl font-bold">{new Set(violations.map((v) => v.residentId)).size}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by resident name or violation type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Pending Review">Pending Review</SelectItem>
                <SelectItem value="Under Investigation">Under Investigation</SelectItem>
                <SelectItem value="Reviewed">Reviewed</SelectItem>
                <SelectItem value="Resolved">Resolved</SelectItem>
                <SelectItem value="Escalated">Escalated</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="Minor">Minor</SelectItem>
                <SelectItem value="Major">Major</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Violations List */}
      <div className="space-y-4">
        {filteredViolations.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <ShieldAlert className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">No violations found matching your criteria.</p>
            </CardContent>
          </Card>
        ) : (
          filteredViolations.map((violation) => {
            const resident = children.find((c) => c.id === violation.residentId);
            const totalPoints = getViolationPointsForResident(violation.residentId);
            return (
              <Card key={violation.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-[#2F3E46]">{resident?.name || 'Unknown Resident'}</h3>
                        <Badge className={getSeverityColor(violation.severity)}>{violation.severity}</Badge>
                        <Badge className={getStatusColor(violation.status)}>{violation.status}</Badge>
                        {violation.assessmentTriggered && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700">Assessment Auto-Created</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Type:</span> {violation.type} | 
                        <span className="font-medium"> Points:</span> {violation.points} | 
                        <span className="font-medium"> Date:</span> {formatShortDate(violation.date)}
                      </p>
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Description:</span> {violation.description || 'No description provided'}
                      </p>
                      {totalPoints >= 5 && (
                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                          totalPoints >= 10 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          <AlertTriangle className="w-4 h-4" />
                          Total Points: {totalPoints} {totalPoints >= 10 ? '(Critical Threshold)' : '(Warning)'}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => openViewDialog(violation)}>
                        <Eye className="w-4 h-4 mr-1" /> View
                      </Button>
                      {(isPsychologist || isCenterHead) && violation.status === 'Pending Review' && (
                        <Button
                          size="sm"
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                          onClick={() => {
                            setSelectedViolation(violation);
                            setReviewForm({ severity: violation.severity, actionTaken: violation.actionTaken || '', status: 'Reviewed' });
                            setIsReviewDialogOpen(true);
                          }}
                        >
                          <ShieldAlert className="w-4 h-4 mr-1" /> Review
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(violation)}>
                        <Edit className="w-4 h-4 mr-1" /> Edit
                      </Button>
                      <Button variant="outline" size="sm" className="text-red-600" onClick={() => openDeleteDialog(violation)}>
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add Violation Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log New Violation</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Resident *</Label>
              <Select value={formData.residentId} onValueChange={(value) => setFormData({ ...formData, residentId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select resident" />
                </SelectTrigger>
                <SelectContent>
                  {children.map((child) => (
                    <SelectItem key={child.id} value={child.id}>
                      {child.name} ({getViolationPointsForResident(child.id)} points)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Violation Type *</Label>
              <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {VIOLATION_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Severity *</Label>
              <Select value={formData.severity} onValueChange={(value) => handleSeverityChange(value as 'Minor' | 'Major' | 'Critical')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the incident..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="Where did it occur?" />
            </div>
            <div className="space-y-2">
              <Label>Reported By *</Label>
              <Select value={formData.reportedBy} onValueChange={(v) => setFormData({ ...formData, reportedBy: v })}>
                <SelectTrigger><SelectValue placeholder="Select staff" /></SelectTrigger>
                <SelectContent>
                  {staffNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                  <SelectItem value="Others">Others...</SelectItem>
                </SelectContent>
              </Select>
              {formData.reportedBy === 'Others' && (
                <Input value={reportedByOther} onChange={(e) => setReportedByOther(e.target.value)} placeholder="Enter name" className="mt-1" />
              )}
            </div>
            <div className="space-y-2">
              <Label>Witnesses</Label>
              <Select value={formData.witnesses} onValueChange={(v) => setFormData({ ...formData, witnesses: v })}>
                <SelectTrigger><SelectValue placeholder="Select witness (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="None">None</SelectItem>
                  {staffNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                  <SelectItem value="Others">Others...</SelectItem>
                </SelectContent>
              </Select>
              {formData.witnesses === 'Others' && (
                <Input value={witnessesOther} onChange={(e) => setWitnessesOther(e.target.value)} placeholder="Enter witness name(s)" className="mt-1" />
              )}
            </div>
            <div className="space-y-2">
              <Label>Action Taken</Label>
              <Input value={formData.actionTaken} onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })} placeholder="Immediate action taken" />
            </div>
            <div className="sm:col-span-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
              <strong>Note:</strong> All violations are saved as <strong>Pending Review</strong>. A Psychologist must review and confirm severity before it is finalized.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsAddDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={handleSubmit} className="bg-[#2F3E46]">Save Violation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Violation Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Violation Details</DialogTitle>
          </DialogHeader>
          {selectedViolation && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2">
                <Badge className={getSeverityColor(selectedViolation.severity)}>{selectedViolation.severity}</Badge>
                <Badge className={getStatusColor(selectedViolation.status)}>{selectedViolation.status}</Badge>
                {selectedViolation.assessmentTriggered && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700">Assessment Auto-Created</Badge>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-500">Resident</p>
                  <p>{children.find(c => c.id === selectedViolation.residentId)?.name || 'Unknown'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-500">Date</p>
                  <p>{formatShortDate(selectedViolation.date)}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-500">Type</p>
                  <p>{selectedViolation.type}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-500">Points</p>
                  <p>{selectedViolation.points}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-500">Location</p>
                  <p>{selectedViolation.location || 'N/A'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-500">Reported By</p>
                  <p>{selectedViolation.reportedBy || 'N/A'}</p>
                </div>
              </div>
              <div>
                <p className="font-medium text-gray-500">Description</p>
                <p className="text-sm">{selectedViolation.description || 'No description'}</p>
              </div>
              {selectedViolation.witnesses && (
                <div>
                  <p className="font-medium text-gray-500">Witnesses</p>
                  <p className="text-sm">{selectedViolation.witnesses}</p>
                </div>
              )}
              {selectedViolation.actionTaken && (
                <div>
                  <p className="font-medium text-gray-500">Action Taken</p>
                  <p className="text-sm">{selectedViolation.actionTaken}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close</Button>
            {selectedViolation && (
              <Button onClick={() => { setIsViewDialogOpen(false); openEditDialog(selectedViolation); }} className="bg-[#2F3E46]">
                <Edit className="w-4 h-4 mr-1" /> Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Violation Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Violation</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Resident *</Label>
              <Select value={formData.residentId} onValueChange={(value) => setFormData({ ...formData, residentId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select resident" />
                </SelectTrigger>
                <SelectContent>
                  {children.map((child) => (
                    <SelectItem key={child.id} value={child.id}>
                      {child.name} ({getViolationPointsForResident(child.id)} points)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Violation Type *</Label>
              <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {VIOLATION_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Severity *</Label>
              <Select value={formData.severity} onValueChange={(value) => handleSeverityChange(value as 'Minor' | 'Major' | 'Critical')}>
                <SelectTrigger>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the incident..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="Where did it occur?" />
            </div>
            <div className="space-y-2">
              <Label>Witnesses</Label>
              <Input value={formData.witnesses} onChange={(e) => setFormData({ ...formData, witnesses: e.target.value })} placeholder="Names of witnesses" />
            </div>
            <div className="space-y-2">
              <Label>Reported By</Label>
              <Input value={formData.reportedBy} onChange={(e) => setFormData({ ...formData, reportedBy: e.target.value })} placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <Label>Action Taken</Label>
              <Input value={formData.actionTaken} onChange={(e) => setFormData({ ...formData, actionTaken: e.target.value })} placeholder="Immediate action taken" />
            </div>
            <div className="space-y-2">
              <Label>Status *</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as Violation['status'] })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending Review">Pending Review</SelectItem>
                  <SelectItem value="Under Investigation">Under Investigation</SelectItem>
                  <SelectItem value="Reviewed">Reviewed</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                  <SelectItem value="Escalated">Escalated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} className="bg-[#2F3E46]">Update Violation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Violation Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this violation record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Psychologist Review Dialog */}
      <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-purple-600" />
              Review Violation
            </DialogTitle>
          </DialogHeader>
          {selectedViolation && (
            <div className="space-y-4 py-2">
              <div className="p-3 bg-gray-50 rounded-lg text-sm space-y-1">
                <p><span className="font-medium">Resident:</span> {children.find(c => c.id === selectedViolation.residentId)?.name || 'Unknown'}</p>
                <p><span className="font-medium">Type:</span> {selectedViolation.type}</p>
                <p><span className="font-medium">Reported on:</span> {formatShortDate(selectedViolation.date)}</p>
                <p><span className="font-medium">Reported by:</span> {selectedViolation.reportedBy || 'N/A'}</p>
                <p className="text-gray-600">{selectedViolation.description}</p>
              </div>
              <div className="space-y-2">
                <Label>Confirm / Adjust Severity</Label>
                <Select value={reviewForm.severity} onValueChange={(v) => setReviewForm(p => ({ ...p, severity: v as 'Minor' | 'Major' | 'Critical' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEVERITY_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Review Status</Label>
                <Select value={reviewForm.status} onValueChange={(v) => setReviewForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Reviewed">Reviewed</SelectItem>
                    <SelectItem value="Under Investigation">Under Investigation</SelectItem>
                    <SelectItem value="Escalated">Escalated</SelectItem>
                    <SelectItem value="Resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Recommended Action / Notes</Label>
                <Textarea
                  value={reviewForm.actionTaken}
                  onChange={(e) => setReviewForm(p => ({ ...p, actionTaken: e.target.value }))}
                  placeholder="Describe recommended intervention or action..."
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReviewDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleReview} className="bg-purple-600 hover:bg-purple-700 text-white">
              <ShieldAlert className="w-4 h-4 mr-1" /> Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
