import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { CheckCircle2, Circle, ChevronRight, AlertTriangle, Lock, ClipboardList, FileText, Loader2, Upload, Clock, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/components/ui/dialog';
import { Textarea } from '@/app/components/ui/textarea';
import { Label } from '@/app/components/ui/label';
import { request } from '@/services/api';
import { useAuth } from '../state/AuthContext';
import { formatShortDate } from '@/utils/dateFormatter';

const CASE_PHASES = [
  'Admission', 'Orientation', 'Observation', 'Rehabilitation',
  'Pre-integration', 'Reintegration', 'Termination',
];

interface PhaseRecord {
  id: string;
  residentId: string;
  phaseName: string;
  enteredAt: string;
  completedAt?: string;
  tasksRequired: string[];
  tasksCompleted: string[];
  isCurrent: boolean;
  enteredBy?: string;
  completedBy?: string;
  notes?: string;
  requirementsMet?: boolean;
  missingRequirements?: { documents: string[]; tasks: string[] };
}

interface PhaseRequirements {
  [phase: string]: {
    requiredDocuments: string[];
    requiredTasks: string[];
  };
}

interface ResidentDoc {
  title: string;
  status: string;
  uploadedBy?: string;
  uploadedAt?: string;
  approvedBy?: string;
  phase?: string;
}

interface Props {
  residentId: string;
  currentPhase: string;
  onPhaseAdvanced?: () => void;
}

export function PhaseProgress({ residentId, currentPhase, onPhaseAdvanced }: Props) {
  const { user } = useAuth();
  const isCenterHead = user?.role === 'centerhead';

  const [history, setHistory] = useState<PhaseRecord[]>([]);
  const [currentRecord, setCurrentRecord] = useState<PhaseRecord | null>(null);
  const [requirements, setRequirements] = useState<PhaseRequirements>({});
  const [residentDocs, setResidentDocs] = useState<ResidentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const [isAdvanceDialogOpen, setIsAdvanceDialogOpen] = useState(false);
  const [advanceNotes, setAdvanceNotes] = useState('');
  const [validationResult, setValidationResult] = useState<{ canAdvance: boolean; missingRequirements: { documents: string[]; tasks: string[] }; message: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [histRes, reqRes, docsRes] = await Promise.all([
        request<{ success: boolean; data: PhaseRecord[] }>(`/phases/resident/${residentId}`),
        request<{ success: boolean; data: PhaseRequirements }>('/phases/requirements'),
        request<{ success: boolean; data: ResidentDoc[] }>(`/documents/resident/${residentId}`),
      ]);
      if (histRes.success) setHistory(histRes.data);
      if (reqRes.success) setRequirements(reqRes.data);
      if (docsRes.success) setResidentDocs(docsRes.data);

      const curRes = await request<{ success: boolean; data: PhaseRecord | null }>(`/phases/resident/${residentId}/current`);
      if (curRes.success) setCurrentRecord(curRes.data);
    } catch { /* silent */ }
    setLoading(false);
  }, [residentId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleToggleTask = async (task: string, done: boolean) => {
    if (!currentRecord) return;
    try {
      const res = await request<{ success: boolean; tasksCompleted: string[] }>(`/phases/${currentRecord.id}/task`, {
        method: 'POST',
        body: JSON.stringify({ task, completed: done }),
      });
      if (res.success) {
        setCurrentRecord(prev => prev ? { ...prev, tasksCompleted: res.tasksCompleted } : prev);
      }
    } catch { /* silent */ }
  };

  const handleValidate = async () => {
    if (!currentRecord) return;
    setValidating(true);
    try {
      const res = await request<{ success: boolean; canAdvance: boolean; missingRequirements: { documents: string[]; tasks: string[] }; message: string }>(
        `/phases/${currentRecord.id}/validate`, { method: 'POST' }
      );
      setValidationResult(res);
      setIsAdvanceDialogOpen(true);
    } catch { /* silent */ }
    setValidating(false);
  };

  const handleAdvance = async () => {
    if (!currentRecord) return;
    setAdvancing(true);
    try {
      await request(`/phases/${currentRecord.id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ notes: advanceNotes, force: isCenterHead && validationResult && !validationResult.canAdvance }),
      });
      setIsAdvanceDialogOpen(false);
      setAdvanceNotes('');
      setValidationResult(null);
      await loadData();
      onPhaseAdvanced?.();
    } catch { /* silent */ }
    setAdvancing(false);
  };

  const currentPhaseIndex = CASE_PHASES.indexOf(currentPhase);
  const currentReq = requirements[currentPhase] || { requiredDocuments: [], requiredTasks: [] };
  const tasksCompleted = currentRecord?.tasksCompleted || [];
  const tasksRequired = currentRecord?.tasksRequired || currentReq.requiredTasks;
  const tasksDone = tasksRequired.filter(t => tasksCompleted.includes(t)).length;
  const tasksTotal = tasksRequired.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Timeline */}
      <Card className="shadow-sm border-none">
        <CardHeader className="border-b border-gray-100 pb-3">
          <CardTitle className="text-sm font-semibold text-[#2F3E46] flex items-center gap-2">
            <ChevronRight className="w-4 h-4 text-[#FFD100]" /> Phase Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex items-center gap-1 flex-wrap">
            {CASE_PHASES.map((phase, idx) => {
              const histEntry = history.find(h => h.phaseName === phase);
              const isCurrent = phase === currentPhase;
              const isDone = histEntry?.completedAt;
              const isFuture = idx > currentPhaseIndex;
              return (
                <div key={phase} className="flex items-center gap-1">
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium transition-all ${
                    isCurrent ? 'bg-[#2F3E46] text-white' :
                    isDone    ? 'bg-green-100 text-green-700' :
                    isFuture  ? 'bg-gray-100 text-gray-400'  :
                                'bg-gray-100 text-gray-500'
                  }`}>
                    {isDone ? <CheckCircle2 className="w-3 h-3" /> : isFuture ? <Lock className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                    <span className="hidden sm:inline">{phase}</span>
                    <span className="sm:hidden">{idx + 1}</span>
                  </div>
                  {idx < CASE_PHASES.length - 1 && (
                    <div className={`w-4 h-0.5 ${isDone ? 'bg-green-300' : 'bg-gray-200'}`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* History table */}
          {history.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="text-left p-2">Phase</th>
                    <th className="text-left p-2">Started</th>
                    <th className="text-left p-2">Completed</th>
                    <th className="text-left p-2">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {history.map(h => (
                    <tr key={h.id} className={h.isCurrent ? 'bg-[#FFD100]/10 font-medium' : ''}>
                      <td className="p-2 flex items-center gap-1">
                        {h.completedAt ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : <Circle className="w-3 h-3 text-gray-400" />}
                        {h.phaseName}
                        {h.isCurrent && <Badge className="ml-1 text-[10px] bg-[#2F3E46] text-white px-1">Current</Badge>}
                      </td>
                      <td className="p-2 text-gray-600">{formatShortDate(h.enteredAt)}</td>
                      <td className="p-2 text-gray-600">{h.completedAt ? formatShortDate(h.completedAt) : '—'}</td>
                      <td className="p-2 text-gray-600">{h.completedBy || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Phase Requirements */}
      {currentRecord && (
        <Card className="shadow-sm border-none border-l-4 border-l-[#FFD100]">
          <CardHeader className="border-b border-gray-100 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-[#2F3E46]">
                Current Phase: <span className="text-[#FFD100]">{currentPhase}</span>
              </CardTitle>
              <Badge className={`text-xs ${tasksDone === tasksTotal && tasksTotal > 0 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                Tasks: {tasksDone}/{tasksTotal}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {/* Required Documents — live status */}
            {currentReq.requiredDocuments.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2 flex items-center gap-1">
                  <FileText className="w-3 h-3" /> Required Documents
                </p>
                <div className="space-y-1.5">
                  {currentReq.requiredDocuments.map(doc => {
                    const uploaded = residentDocs.find(
                      d => d.title === doc && (d.phase === currentPhase || !d.phase)
                    );
                    const status = uploaded?.status || 'Missing';
                    return (
                      <div key={doc} className={`flex items-center gap-2 text-sm p-2 rounded-lg border ${
                        status === 'Approved'  ? 'bg-green-50 border-green-200' :
                        status === 'Submitted' ? 'bg-blue-50 border-blue-200' :
                        status === 'Rejected'  ? 'bg-red-50 border-red-200' :
                                                 'bg-gray-50 border-gray-200'
                      }`}>
                        {status === 'Approved'  ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" /> :
                         status === 'Submitted' ? <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" /> :
                         status === 'Rejected'  ? <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" /> :
                                                  <Circle className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                        <span className={`flex-1 ${
                          status === 'Approved' ? 'text-green-800 font-medium' :
                          status === 'Submitted' ? 'text-blue-800' :
                          status === 'Rejected' ? 'text-red-700 line-through' :
                          'text-gray-600'
                        }`}>{doc}</span>
                        <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                          status === 'Approved'  ? 'bg-green-100 text-green-700' :
                          status === 'Submitted' ? 'bg-blue-100 text-blue-700' :
                          status === 'Rejected'  ? 'bg-red-100 text-red-700' :
                                                   'bg-gray-200 text-gray-500'
                        }`}>{status}</span>
                        {status === 'Missing' || status === 'Rejected' ? (
                          <a href="/documents" className="text-[10px] text-[#2F3E46] underline flex items-center gap-0.5 shrink-0">
                            <Upload className="w-3 h-3" /> Upload
                          </a>
                        ) : status === 'Submitted' ? (
                          <span className="text-[10px] text-blue-500 italic shrink-0">Pending review</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                {isCenterHead && residentDocs.some(d =>
                  currentReq.requiredDocuments.includes(d.title) && d.status === 'Submitted'
                ) && (
                  <a href="/documents" className="mt-2 flex items-center gap-1 text-xs text-[#2F3E46] font-semibold hover:underline">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Go to Documents to approve pending submissions
                  </a>
                )}
              </div>
            )}

            {/* Checklist Tasks */}
            {tasksRequired.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2 flex items-center gap-1">
                  <ClipboardList className="w-3 h-3" /> Checklist
                </p>
                <div className="space-y-1">
                  {tasksRequired.map(task => {
                    const done = tasksCompleted.includes(task);
                    return (
                      <label key={task} className="flex items-start gap-2 text-sm cursor-pointer p-1.5 rounded hover:bg-gray-50 group">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={(e) => handleToggleTask(task, e.target.checked)}
                          className="mt-0.5 accent-green-600"
                          disabled={!isCenterHead && user?.role !== 'socialworker'}
                        />
                        <span className={done ? 'line-through text-gray-400' : 'text-gray-700'}>{task}</span>
                        {done && <CheckCircle2 className="w-3.5 h-3.5 text-green-500 ml-auto shrink-0" />}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Advance Button */}
            {(isCenterHead || user?.role === 'socialworker') && currentPhase !== 'Termination' && (
              <div className="pt-2 border-t border-gray-100">
                <Button
                  onClick={handleValidate}
                  disabled={validating}
                  className="w-full bg-[#2F3E46] hover:bg-[#1e2a30] text-white"
                  size="sm"
                >
                  {validating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ChevronRight className="w-4 h-4 mr-2" />}
                  Check & Advance to Next Phase
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Advance Dialog */}
      <Dialog open={isAdvanceDialogOpen} onOpenChange={setIsAdvanceDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {validationResult?.canAdvance
                ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                : <AlertTriangle className="w-5 h-5 text-orange-500" />}
              Advance Phase: {currentPhase}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className={`p-3 rounded-lg text-sm ${validationResult?.canAdvance ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-orange-50 text-orange-800 border border-orange-200'}`}>
              {validationResult?.message}
            </div>

            {validationResult && !validationResult.canAdvance && (
              <div className="space-y-2">
                {validationResult.missingRequirements.documents.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-red-600 mb-1">Missing Documents:</p>
                    {validationResult.missingRequirements.documents.map(d => (
                      <div key={d} className="flex items-center gap-1 text-xs text-red-700 ml-2">
                        <AlertTriangle className="w-3 h-3" /> {d}
                      </div>
                    ))}
                  </div>
                )}
                {validationResult.missingRequirements.tasks.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-orange-600 mb-1">Incomplete Tasks:</p>
                    {validationResult.missingRequirements.tasks.map(t => (
                      <div key={t} className="flex items-center gap-1 text-xs text-orange-700 ml-2">
                        <Circle className="w-3 h-3" /> {t}
                      </div>
                    ))}
                  </div>
                )}
                {isCenterHead && (
                  <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                    <strong>Center Head Override:</strong> You can force-advance despite incomplete requirements.
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs">Notes (optional)</Label>
              <Textarea
                value={advanceNotes}
                onChange={e => setAdvanceNotes(e.target.value)}
                placeholder="Add notes about this phase completion..."
                rows={2}
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdvanceDialogOpen(false)}>Cancel</Button>
            {(validationResult?.canAdvance || isCenterHead) && (
              <Button
                onClick={handleAdvance}
                disabled={advancing}
                className={validationResult?.canAdvance ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-orange-500 hover:bg-orange-600 text-white'}
              >
                {advancing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ChevronRight className="w-4 h-4 mr-2" />}
                {validationResult?.canAdvance ? 'Advance Phase' : 'Force Advance (Override)'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
