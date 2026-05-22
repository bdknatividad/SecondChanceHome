import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData, BehavioralLog, Child, Violation } from '../state/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  ArrowLeft, ShieldAlert, CalendarCheck, Plus,
  User, MapPin, Stethoscope, CheckCircle2, Circle,
  ClipboardList, Eye, BookOpen, Heart, Plane, RefreshCw, Flag,
  ChevronLeft, ChevronRight, Clock, AlertTriangle, FileText,
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { getAssessmentTypeForViolation } from '@/utils/interventionRules';
import { formatShortDate } from '@/utils/dateFormatter';
import { PhaseProgress } from './PhaseProgress';

interface PhaseConfig {
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  tasks: string[];
}

const PHASE_CONFIG: PhaseConfig[] = [
  {
    label: 'Admission Phase',
    shortLabel: 'Admission',
    description: 'Initial intake, documentation, and orientation to the facility.',
    icon: <ClipboardList className="w-5 h-5" />,
    color: 'text-violet-600',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-400',
    tasks: ['Complete intake forms', 'Medical screening', 'Initial risk assessment', 'Family notification'],
  },
  {
    label: 'Orientation Phase',
    shortLabel: 'Orientation',
    description: 'Familiarization with house rules, schedules, and program expectations.',
    icon: <Eye className="w-5 h-5" />,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-400',
    tasks: ['House rules orientation', 'Staff introductions', 'Program overview', 'Schedule familiarization'],
  },
  {
    label: 'Enculturation/Observation Phase',
    shortLabel: 'Observation',
    description: 'Behavioral observation, case study completion, and adjustment to the program.',
    icon: <Eye className="w-5 h-5" />,
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-400',
    tasks: ['Behavioral observation', 'Social Case Study Report', 'Psychological assessment', 'Initial intervention plan'],
  },
  {
    label: 'Caring & Rehabilitation Phase / DP or IPP Implementation',
    shortLabel: 'Rehabilitation',
    description: 'Active implementation of the Diversion Plan or Individualized Placement Plan.',
    icon: <BookOpen className="w-5 h-5" />,
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-400',
    tasks: ['DP / IPP implementation', 'Counseling sessions', 'Skills training', 'Regular progress review'],
  },
  {
    label: 'Pre-integration Phase',
    shortLabel: 'Pre-integration',
    description: 'Preparation for reintegration into family and community life.',
    icon: <Heart className="w-5 h-5" />,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-400',
    tasks: ['Family counseling', 'Community linkage', 'Livelihood preparation', 'Exit assessment'],
  },
  {
    label: 'Reintegration/Aftercare Program',
    shortLabel: 'Reintegration',
    description: 'Active reintegration with community follow-up and aftercare support.',
    icon: <RefreshCw className="w-5 h-5" />,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-400',
    tasks: ['Home visits', 'School / work enrollment', 'Community monitoring', 'Aftercare counseling'],
  },
  {
    label: 'Termination Phase',
    shortLabel: 'Termination',
    description: 'Formal case closure with final documentation and discharge proceedings.',
    icon: <Flag className="w-5 h-5" />,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-400',
    tasks: ['Final case conference', 'Discharge documents', 'Terminal report', 'Case archive'],
  },
];

const casePhases = PHASE_CONFIG.map((p) => p.label);

export function ChildDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { children, updateChild, addAssessment, addViolation, violations, refreshData } = useData();

  const [activeTab, setActiveTab] = useState('personal');
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: '',
    severity: 'Low' as 'Low' | 'Medium' | 'High',
    points: 0,
  });

  const child = useMemo(() => children.find((c) => c.id === id), [id, children]);

  // Get violations for this child from the violations table
  const childViolations = useMemo(() => violations.filter((v) => v.residentId === id), [violations, id]);


  // Calculate total violation points from proper violations table
  const totalViolationPoints = useMemo(() => childViolations.filter(v => v.status !== 'Resolved').reduce((sum, v) => sum + v.points, 0), [childViolations]);

  const behaviorSummary = useMemo(() => {
    if (totalViolationPoints >= 10) return { totalPoints: totalViolationPoints, status: 'CRITICAL FLAG', color: 'bg-red-600' };
    if (totalViolationPoints >= 5)  return { totalPoints: totalViolationPoints, status: 'Monitoring',    color: 'bg-amber-500' };
    return { totalPoints: totalViolationPoints, status: 'Good Standing', color: 'bg-green-500' };
  }, [totalViolationPoints]);

  const handleAddLog = async () => {
    if (!child || !formData.type.trim()) return;

    // Map severity to system severity levels
    const severityMap: Record<string, 'Minor' | 'Major' | 'Critical'> = {
      'Low': 'Minor',
      'Medium': 'Major',
      'High': 'Critical'
    };

    // Create violation in the proper violations table
    const violationData = {
      residentId: child.id,
      date: new Date().toISOString().split('T')[0],
      type: formData.type,
      description: `Violation recorded from ChildDetail: ${formData.type}`,
      severity: severityMap[formData.severity] || 'Minor',
      points: Number(formData.points),
      location: '',
      witnesses: '',
      reportedBy: '',
      actionTaken: '',
      status: 'Pending Review' as const,
      requiresAssessment: true,
      assessmentTriggered: false,
    };

    // This will auto-create assessment and alerts via backend
    const result = await addViolation(violationData);

    // Also update local behavioral logs for backwards compatibility
    const newLogEntry: BehavioralLog = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      type: formData.type,
      severity: formData.severity,
      points: Number(formData.points),
    };

    const updatedLogs = [...(child.behavioralLogs || []), newLogEntry];
    updateChild(child.id, { behavioralLogs: updatedLogs });

    setIsLogModalOpen(false);
    setFormData({ type: '', severity: 'Low', points: 0 });

    // Refresh data to sync backend-generated alerts, assessments, violations
    setTimeout(() => refreshData(), 500);
  };

  // Auto-assign penalty points based on severity when severity changes
  const handleSeverityChange = (severity: 'Low' | 'Medium' | 'High') => {
    const defaultPoints = severity === 'High' ? 5 : severity === 'Medium' ? 3 : 1;
    setFormData((prev) => ({ ...prev, severity, points: defaultPoints }));
  };

  if (!child) return <div className="p-10 text-center">Resident record not found.</div>;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <Button onClick={() => navigate('/children')} variant="ghost" className="flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Badge className={`${behaviorSummary.color} text-white px-4 py-1.5 flex gap-2 shadow-sm`}>
          <ShieldAlert className="w-4 h-4" /> {behaviorSummary.status}: {behaviorSummary.totalPoints} Points
        </Badge>
      </div>

      <Card className="border-l-4 border-l-[#2F3E46]">
        <CardContent className="p-6">
          <h2 className="text-2xl font-bold text-[#2F3E46]">{child.name}</h2>
          <p className="text-sm text-gray-500">ID: {child.id} | Case Type: {child.caseType}</p>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 bg-gray-100/50 p-1">
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="case">Case Progress</TabsTrigger>
          <TabsTrigger value="timeline">Phase Timeline</TabsTrigger>
          <TabsTrigger value="medical">Medical</TabsTrigger>
          <TabsTrigger value="behavioral">Behavioral</TabsTrigger>
        </TabsList>

        {/* PERSONAL INFO TAB */}
        <TabsContent value="personal" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <User className="w-4 h-4" /> Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between border-b pb-1">
                  <span>Age / Gender:</span>
                  <span className="font-semibold">{child.age} / {child.gender}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span>Birth Date:</span>
                  <span className="font-semibold">{formatShortDate(child.birthDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Admission:</span>
                  <span className="font-semibold">{formatShortDate(child.admissionDate)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Location
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Address:</span>
                  <span className="font-semibold text-right max-w-[200px]">{child.address || 'N/A'}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* CASE PROGRESS TAB */}
        <TabsContent value="case" className="mt-4 space-y-5">
          {(() => {
            const currentIndex = casePhases.indexOf(child.casePhase ?? '');
            const safeIndex = currentIndex === -1 ? 0 : currentIndex;
            const progressPct = Math.round(((safeIndex + 1) / casePhases.length) * 100);
            const currentPhase = PHASE_CONFIG[safeIndex];

            return (
              <>
                {/* ── SUMMARY BANNER ── */}
                <Card className={`border-l-4 ${currentPhase.borderColor} shadow-sm`}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className={`p-3 rounded-xl ${currentPhase.bgColor} shrink-0`}>
                      <span className={currentPhase.color}>{currentPhase.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase font-bold tracking-widest text-gray-400 mb-0.5">
                        Current Phase — {safeIndex + 1} of {casePhases.length}
                      </p>
                      <h3 className={`text-lg font-black ${currentPhase.color} leading-tight`}>
                        {currentPhase.shortLabel}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{currentPhase.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-3xl font-black ${currentPhase.color}`}>{progressPct}%</span>
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide">Complete</p>
                    </div>
                  </CardContent>
                </Card>

                {/* ── HORIZONTAL PROGRESS BAR ── */}
                <Card className="shadow-sm">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex justify-between items-center text-xs text-gray-500 font-medium">
                      <span>Admission</span>
                      <span>Termination</span>
                    </div>
                    {/* Track */}
                    <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${progressPct}%`,
                          background: 'linear-gradient(90deg, #6d28d9, #2563eb, #0891b2, #d97706, #ea580c, #16a34a, #059669)',
                          backgroundSize: '700% 100%',
                          backgroundPosition: `${(safeIndex / (casePhases.length - 1)) * 100}% 0`,
                        }}
                      />
                    </div>
                    {/* Phase dots */}
                    <div className="flex justify-between mt-1">
                      {PHASE_CONFIG.map((phase, i) => {
                        const done = i < safeIndex;
                        const active = i === safeIndex;
                        return (
                          <button
                            key={phase.label}
                            title={phase.label}
                            onClick={() => updateChild(child.id, { casePhase: phase.label })}
                            className="flex flex-col items-center gap-1 group"
                          >
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-200
                                ${active
                                  ? `${phase.bgColor} ${phase.borderColor} shadow-md scale-110`
                                  : done
                                  ? 'bg-gray-200 border-gray-300'
                                  : 'bg-white border-gray-200 opacity-50 group-hover:opacity-80'
                                }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-gray-400" />
                              ) : active ? (
                                <span className={phase.color}>{phase.icon}</span>
                              ) : (
                                <Circle className="w-3 h-3 text-gray-300" />
                              )}
                            </div>
                            <span
                              className={`text-[9px] font-semibold leading-tight text-center max-w-[52px] hidden sm:block
                                ${active ? phase.color : done ? 'text-gray-400' : 'text-gray-300'}`}
                            >
                              {phase.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* ── PHASE DETAIL CARD ── */}
                <Card className={`border ${currentPhase.borderColor} ${currentPhase.bgColor}/20 shadow-sm`}>
                  <CardHeader className="pb-2">
                    <CardTitle className={`text-sm font-bold flex items-center gap-2 ${currentPhase.color}`}>
                      {currentPhase.icon}
                      Phase {safeIndex + 1}: {currentPhase.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-gray-600">{currentPhase.description}</p>

                    {/* Task checklist */}
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400 mb-2 tracking-wider">
                        Phase Requirements
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentPhase.tasks.map((task) => (
                          <div key={task} className="flex items-center gap-2 text-sm text-gray-700">
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${currentPhase.color}`} />
                            {task}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Navigation info — actual advancement done via Phase Timeline tab */}
                    <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-400 font-medium">
                        Phase {safeIndex + 1} of {casePhases.length}
                      </span>
                      <span className="text-xs text-gray-500 italic">Use the Phase Timeline tab to advance phases with validation.</span>
                    </div>
                  </CardContent>
                </Card>

                {/* ── PHASE SELECTOR (manual override) ── */}
                <Card className="shadow-sm">
                  <CardContent className="p-5 space-y-3">
                    <Label className="font-bold text-xs uppercase text-gray-400 tracking-wider">
                      Manual Phase Override
                    </Label>
                    <Select
                      value={child.casePhase}
                      onValueChange={(val) => updateChild(child.id, { casePhase: val })}
                    >
                      <SelectTrigger className={`h-10 font-bold border-2 ${currentPhase.borderColor} ${currentPhase.bgColor} ${currentPhase.color}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {casePhases.map((p, i) => (
                          <SelectItem key={p} value={p}>
                            {i + 1}. {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </>
            );
          })()}
        </TabsContent>

        {/* PHASE TIMELINE TAB */}
        <TabsContent value="timeline" className="mt-4">
          <PhaseProgress
            residentId={child.id}
            currentPhase={child.casePhase || 'Admission'}
            onPhaseAdvanced={() => refreshData()}
          />
        </TabsContent>

        {/* MEDICAL TAB */}
        <TabsContent value="medical" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <Card className="bg-green-50/50 border-green-100">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 bg-white rounded-lg shadow-sm">
                  <CalendarCheck className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-green-600 tracking-wider">Last Checkup</p>
                  <p className="text-xl font-black text-slate-700">{child.lastCheckup || '—'}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-slate-600">Medical Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-500 italic">
                {child.notes || 'No known allergies. Up to date with basic vaccinations.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm font-bold text-slate-700">Health & Medical History</CardTitle>
              <Button size="sm" className="bg-[#2F3E46] hover:bg-[#263440] text-white flex gap-2 h-8">
                <Plus className="w-4 h-4" /> Add Document
              </Button>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-gray-100 overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 border-b text-gray-600">
                    <tr>
                      <th className="p-3 font-semibold">Document Name</th>
                      <th className="p-3 font-semibold">Category</th>
                      <th className="p-3 font-semibold">Date Uploaded</th>
                      <th className="p-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {(child.medicalRecords || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-10 text-center">
                          <div className="flex flex-col items-center gap-2 opacity-30">
                            <Stethoscope className="w-10 h-10" />
                            <p className="text-sm italic">No medical records found for this resident.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      (child.medicalRecords || []).map((rec) => (
                        <tr key={rec.id} className="hover:bg-gray-50/50">
                          <td className="p-3">{rec.name}</td>
                          <td className="p-3">{rec.category}</td>
                          <td className="p-3">{rec.dateUploaded}</td>
                          <td className="p-3 text-right">—</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* BEHAVIORAL TAB */}
        <TabsContent value="behavioral" className="mt-4 space-y-4">
          {/* Violation Points Summary */}
          <Card className={totalViolationPoints >= 10 ? 'bg-red-50 border-red-200' : totalViolationPoints >= 5 ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldAlert className={`w-8 h-8 ${totalViolationPoints >= 10 ? 'text-red-600' : totalViolationPoints >= 5 ? 'text-orange-600' : 'text-green-600'}`} />
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Active Violation Points</p>
                    <p className={`text-2xl font-bold ${totalViolationPoints >= 10 ? 'text-red-600' : totalViolationPoints >= 5 ? 'text-orange-600' : 'text-green-600'}`}>
                      {totalViolationPoints} Points
                    </p>
                  </div>
                </div>
                <Badge className={totalViolationPoints >= 10 ? 'bg-red-600 text-white' : totalViolationPoints >= 5 ? 'bg-orange-500 text-white' : 'bg-green-500 text-white'}>
                  {totalViolationPoints >= 10 ? 'CRITICAL' : totalViolationPoints >= 5 ? 'MONITORING' : 'GOOD STANDING'}
                </Badge>
              </div>
              {totalViolationPoints >= 5 && (
                <p className="text-xs mt-2 text-gray-600 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  {totalViolationPoints >= 10 
                    ? 'Critical threshold reached. Immediate intervention required.' 
                    : 'Warning threshold reached. Monitor resident closely.'}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-gray-700">Violation History</h3>
            <Button onClick={() => setIsLogModalOpen(true)} className="bg-red-600 hover:bg-red-700">
              <Plus className="mr-2 h-4 w-4" /> Add Violation
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b text-gray-600">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Severity</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {childViolations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-gray-400 italic text-sm">
                        No violations recorded in system.
                      </td>
                    </tr>
                  ) : (
                    childViolations.map((violation) => (
                      <tr key={violation.id} className={`hover:bg-gray-50/50 ${violation.status === 'Resolved' ? 'opacity-60' : ''}`}>
                        <td className="p-3">{formatShortDate(violation.date)}</td>
                        <td className="p-3 font-medium">{violation.type}</td>
                        <td className="p-3">
                          <Badge
                            variant="outline"
                            className={
                              violation.severity === 'Critical'
                                ? 'border-red-400 text-red-600'
                                : violation.severity === 'Major'
                                ? 'border-orange-400 text-orange-600'
                                : 'border-yellow-400 text-yellow-600'
                            }
                          >
                            {violation.severity}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <Badge className={
                            violation.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                            violation.status === 'Under Investigation' ? 'bg-blue-100 text-blue-800' :
                            violation.status === 'Escalated' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }>
                            {violation.status}
                          </Badge>
                          {violation.assessmentTriggered && (
                            <span className="ml-1 text-xs text-blue-600" title="Assessment auto-created">(A)</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-bold">{violation.points}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Old behavioral logs (legacy data) */}
          {(child.behavioralLogs || []).length > 0 && (
            <Card className="opacity-75">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-gray-500">Legacy Behavioral Logs (Pre-Migration)</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm text-left">
                  <tbody className="divide-y">
                    {child.behavioralLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/50">
                        <td className="p-2 text-xs">{formatShortDate(log.date)}</td>
                        <td className="p-2 text-xs">{log.type}</td>
                        <td className="p-2 text-xs text-right">{log.points} pts</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* VIOLATION MODAL */}
      <Dialog open={isLogModalOpen} onOpenChange={setIsLogModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Violation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Infraction Type</Label>
              <Input
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              />
              <p className="text-xs text-gray-400 italic">
                The assessment type will be determined automatically based on the infraction.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={formData.severity} onValueChange={(v) => handleSeverityChange(v as 'Low' | 'Medium' | 'High')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low (1 pt)</SelectItem>
                  <SelectItem value="Medium">Medium (3 pts)</SelectItem>
                  <SelectItem value="High">High (5 pts)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Penalty Points</Label>
              <Input
                type="number"
                min={0}
                value={formData.points}
                onChange={(e) => setFormData({ ...formData, points: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsLogModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAddLog} className="bg-red-700 hover:bg-red-800 text-white">
              Confirm Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
