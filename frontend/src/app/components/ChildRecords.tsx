import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Search, Plus, Eye, Edit, Trash2, Clock3, AlertCircle, User, Calendar } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/app/components/ui/alert-dialog';
import { useData } from '../state/DataContext';
import { formatPHDate } from '@/utils/dateFormatter';

type Gender = 'Male' | 'Female';

interface ChildFormState {
  name: string;
  age: string;
  gender: Gender | '';
  admissionDate: string;
  birthDate: string;
  address: string;
  legalCategory: string;
  caseType: string;
  isRepeatOffender: boolean;
  previousCaseDetails: string;
}

const EMPTY_FORM: ChildFormState = {
  name: '',
  age: '',
  gender: '',
  admissionDate: '',
  birthDate: '',
  address: '',
  legalCategory: '',
  caseType: '',
  isRepeatOffender: false,
  previousCaseDetails: '',
};

export function ChildRecords() {
  const navigate = useNavigate();
  const { children, addChild, updateChild, deleteChild } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [childToDelete, setChildToDelete] = useState<string | null>(null);
  const [form, setForm] = useState<ChildFormState>(EMPTY_FORM);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const openAdd = () => {
    resetForm();
    setIsFormOpen(true);
  };

  const openEdit = (childId: string) => {
    const child = children.find((c) => c.id === childId);
    if (!child) return;
    setForm({
      name: child.name,
      age: child.age.toString(),
      gender: child.gender,
      admissionDate: child.admissionDate,
      birthDate: child.birthDate || '',
      address: child.address || '',
      legalCategory: child.legalCategory,
      caseType: child.caseType,
      isRepeatOffender: child.isRepeatOffender,
      previousCaseDetails: child.previousCaseDetails || '',
    });
    setEditingId(childId);
    setIsFormOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) { alert('Full name is required.'); return; }
    if (!form.gender) { alert('Please select a gender.'); return; }
    if (!form.legalCategory) { alert('Please select a legal category.'); return; }
    if (!form.caseType.trim()) { alert('Specific offense is required.'); return; }
    if (form.isRepeatOffender && !form.previousCaseDetails.trim()) {
      alert('Please specify previous case details for repeat offenders.');
      return;
    }

    const existing = editingId ? children.find((c) => c.id === editingId) : null;

    const childData = {
      name: form.name.trim(),
      age: parseInt(form.age) || 0,
      gender: form.gender as Gender,
      admissionDate: form.admissionDate || new Date().toISOString().split('T')[0],
      birthDate: form.birthDate || undefined,
      address: form.address.trim() || undefined,
      legalCategory: form.legalCategory,
      caseType: form.caseType.trim(),
      isRepeatOffender: form.isRepeatOffender,
      previousCaseDetails: form.isRepeatOffender ? form.previousCaseDetails : '',
      status: existing?.status ?? ('Active' as const),
      casePhase: existing?.casePhase ?? 'Admission',
      documentsComplete: existing?.documentsComplete ?? false,
    };

    try {
      if (editingId) {
        updateChild(editingId, childData);
      } else {
        addChild(childData);
      }
      setIsFormOpen(false);
      resetForm();
    } catch (err) {
      console.error('Error saving child record:', err);
      alert('Failed to save record. Please check the data.');
    }
  };

  const handleDelete = (childId: string) => {
    setChildToDelete(childId);
  };

  const filteredChildren = children.filter(
    (child) =>
      (child.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      child.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 p-4">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#2F3E46]">Child Records</h2>
          <p className="text-sm text-gray-500">Manage CICL beneficiaries</p>
        </div>
        <Button
          style={{ backgroundColor: '#FFD100', color: '#2F3E46' }}
          className="hover:opacity-90 font-bold shadow-sm rounded-lg"
          onClick={openAdd}
        >
          <Plus className="w-4 h-4 mr-2" /> Add Child
        </Button>
      </div>

      {/* FORM SECTION */}
      {isFormOpen && (
        <Card className="border-2 shadow-lg" style={{ borderColor: '#2F3E46' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-6 text-[#2F3E46]">
              <Edit className="w-5 h-5 text-[#FFD100]" />
              <h3 className="text-lg font-bold">
                {editingId ? 'Edit Child Record' : 'New Child Record'}
              </h3>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Full Name */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Full Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className="rounded-xl"
                />
              </div>

              {/* Age */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Age *</Label>
                <Input
                  type="number"
                  min={0}
                  max={17}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  placeholder="15"
                  className="rounded-xl"
                />
              </div>

              {/* Gender — fixed: uses controlled value, never empty string in SelectItem */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Gender *</Label>
                <Select
                  value={form.gender || undefined}
                  onValueChange={(val: Gender) => setForm({ ...form, gender: val })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select Gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Birth Date */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Birth Date</Label>
                <Input
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                  className="rounded-xl"
                />
              </div>

              {/* Admission Date */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Admission Date *</Label>
                <Input
                  type="date"
                  value={form.admissionDate}
                  onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
                  className="rounded-xl"
                />
              </div>

              {/* Legal Category */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Legal Category *</Label>
                <Select
                  value={form.legalCategory || undefined}
                  onValueChange={(val) => setForm({ ...form, legalCategory: val })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Diversion Plan">Diversion Plan</SelectItem>
                    <SelectItem value="Court Diversion">Court Diversion</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Specific Offense */}
              <div className="space-y-2">
                <Label className="font-bold text-[#2F3E46]">Specific Offense *</Label>
                <Input
                  value={form.caseType}
                  onChange={(e) => setForm({ ...form, caseType: e.target.value })}
                  placeholder="e.g. Theft"
                  className="rounded-xl"
                />
              </div>

              {/* Address — spans full width */}
              <div className="md:col-span-2 space-y-2">
                <Label className="font-bold text-[#2F3E46]">Home Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="e.g. Brgy. San Jose, Caloocan City"
                  className="rounded-xl"
                />
              </div>

              {/* Case History */}
              <div className="md:col-span-2 space-y-2 pt-2 border-t">
                <Label className="text-[#2F3E46] font-bold">Case History *</Label>
                <Select
                  value={form.isRepeatOffender ? 'Yes' : 'No'}
                  onValueChange={(val) =>
                    setForm({ ...form, isRepeatOffender: val === 'Yes' })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Select History" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="No">First Time Offender</SelectItem>
                    <SelectItem value="Yes">Repeat Offender / Recidivist</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.isRepeatOffender && (
                <div className="md:col-span-2 space-y-2 bg-amber-50 p-4 rounded-lg border border-amber-200">
                  <Label className="flex items-center gap-2 text-amber-900 font-bold italic">
                    <Clock3 className="w-4 h-4" /> Previous Case Specification *
                  </Label>
                  <Input
                    placeholder="e.g. Theft (2024) — Regional Rehabilitation Center"
                    value={form.previousCaseDetails}
                    onChange={(e) =>
                      setForm({ ...form, previousCaseDetails: e.target.value })
                    }
                    className="bg-white border-amber-300 rounded-xl"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => { setIsFormOpen(false); resetForm(); }}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                style={{ backgroundColor: '#2F3E46', color: 'white' }}
                onClick={handleSave}
                className="rounded-xl px-8 font-bold"
              >
                {editingId ? 'Update Record' : 'Save Record'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SEARCH */}
      <div className="relative w-full md:w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          className="pl-10 bg-white border-gray-200 rounded-xl"
          placeholder="Search by name or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* LIST */}
      <div className="grid gap-4">
        {filteredChildren.length > 0 ? (
          filteredChildren.map((child) => (
            <Card
              key={child.id}
              style={{ backgroundColor: '#2F3E46' }}
              className="border-none shadow-lg overflow-hidden hover:scale-[1.005] transition-all duration-200 rounded-2xl text-white"
            >
              <CardContent className="p-0 flex flex-col md:flex-row">
                <div style={{ backgroundColor: '#FFD100' }} className="w-1.5" />
                <div className="p-6 flex-1 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  {/* Info */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-xl font-bold tracking-tight">{child.name}</h3>
                      <Badge className="bg-white/10 text-[#FFD100] border-none text-[10px] uppercase font-bold">
                        {child.legalCategory}
                      </Badge>
                      {child.isRepeatOffender && (
                        <Badge className="bg-orange-500/20 text-orange-300 border-none text-[10px] uppercase font-bold">
                          Repeat Offender
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2 text-sm opacity-90">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <User size={14} className="text-[#FFD100]" />
                          <span>{child.age} yrs old • {child.gender}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar size={14} className="text-[#FFD100]" />
                          <span>Admitted: {formatPHDate(child.admissionDate)}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="border-gray-500 text-gray-400 font-normal text-xs">
                            {child.id}
                          </Badge>
                          <span className="font-medium text-[#FFD100]">{child.caseType}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs opacity-70">{child.casePhase}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-4 md:pt-0 border-t md:border-t-0 md:border-l md:pl-6 border-white/10">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/10 gap-2"
                      onClick={() => navigate(`/children/${child.id}`)}
                    >
                      <Eye size={16} className="text-[#FFD100]" /> View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/10 gap-2"
                      onClick={() => openEdit(child.id)}
                    >
                      <Edit size={16} className="text-[#FFD100]" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10 gap-2"
                      onClick={() => handleDelete(child.id)}
                    >
                      <Trash2 size={16} /> Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-16 text-gray-400">
            <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p>No records found matching your search.</p>
          </div>
        )}
      </div>

      {/* DELETE CONFIRM DIALOG */}
      <AlertDialog open={!!childToDelete} onOpenChange={(open) => { if (!open) setChildToDelete(null); }}>
        <AlertDialogContent className="bg-white rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#2F3E46] font-bold">Confirm Delete</AlertDialogTitle>
            <AlertDialogDescription>
              Delete record for <strong>{children.find(c => c.id === childToDelete)?.name}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => { if (childToDelete) deleteChild(childToDelete); setChildToDelete(null); }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
