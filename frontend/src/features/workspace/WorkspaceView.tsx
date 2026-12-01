import React, { useState, useEffect } from 'react';
import {
  FolderGit2,
  Plus,
  Play,
  RotateCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCode,
  ListTodo,
  Sparkles
} from 'lucide-react';
import { api } from '../../services/api';
import { Task } from '../../types';

export const WorkspaceView: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState('code_generation');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const list = await api.listTasks();
      setTasks(list);
      if (list.length > 0 && !selectedTask) {
        setSelectedTask(list[0]);
      }
    } catch (e: any) {
      console.error('Failed to load tasks', e);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || isCreating) return;

    setIsCreating(true);
    try {
      const task = await api.createTask(newTaskType, newTaskTitle, newTaskDesc);
      setTasks((prev) => [task, ...prev]);
      setSelectedTask(task);
      setNewTaskTitle('');
      setNewTaskDesc('');

      // Auto-trigger plan generation
      const planned = await api.planTask(task.id);
      setSelectedTask({ ...task, status: planned.status, plan_json: planned.plan });
    } catch (err: any) {
      alert(`Task creation failed: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCancelTask = async (id: string) => {
    try {
      await api.cancelTask(id);
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: 'Cancelled' } : t))
      );
      if (selectedTask?.id === id) {
        setSelectedTask({ ...selectedTask, status: 'Cancelled' });
      }
    } catch (err: any) {
      alert(`Cancel failed: ${err.message}`);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-emerald-400" />
            <span>Project Workspace & Task Orchestrator</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Coordinate multi-step autonomous tasks, track checkpoints, and view execution lifecycle states.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Task Creator & List */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleCreateTask} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Dispatch Autonomous Task
            </h4>
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Task Goal (e.g. Build FastAPI CRUD with JWT auth)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
            />
            <div className="flex gap-2">
              <select
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 outline-none"
              >
                <option value="code_generation">Code Generation</option>
                <option value="bug_fix">Bug Fix Pipeline</option>
                <option value="research">Scholarly Research</option>
                <option value="document_qa">Document Analysis</option>
              </select>
              <button
                type="submit"
                disabled={isCreating || !newTaskTitle.trim()}
                className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
              >
                {isCreating ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                <span>Create Task</span>
              </button>
            </div>
          </form>

          {/* Active Tasks List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Task Queue ({tasks.length})
            </h4>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {tasks.map((t) => {
                const isSelected = selectedTask?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTask(t)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 border-emerald-500/80 shadow-md'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-200 truncate pr-2">{t.title}</span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {t.status}
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${Math.round(t.progress * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {tasks.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-6">No tasks in queue.</p>
              )}
            </div>
          </div>
        </div>

        {/* Task Details & Step Execution Plan */}
        <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800 rounded-3xl p-6">
          {selectedTask ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {selectedTask.task_type}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1.5">{selectedTask.title}</h3>
                </div>
                {selectedTask.status !== 'Completed' && selectedTask.status !== 'Cancelled' && (
                  <button
                    onClick={() => handleCancelTask(selectedTask.id)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-400 rounded-xl text-xs font-semibold"
                  >
                    Cancel Task
                  </button>
                )}
              </div>

              {/* Execution Plan Steps */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <ListTodo className="w-3.5 h-3.5" />
                  <span>Sequential Plan of Execution</span>
                </h4>
                <div className="space-y-2">
                  {selectedTask.plan_json && selectedTask.plan_json.length > 0 ? (
                    selectedTask.plan_json.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-300">
                          {idx + 1}. {step.step}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          {step.status}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 italic">No plan steps generated.</p>
                  )}
                </div>
              </div>

              {/* Checkpoint Artifacts & Outputs */}
              {selectedTask.result_json && Object.keys(selectedTask.result_json).length > 0 && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl font-mono text-xs text-slate-300">
                  <h5 className="font-bold text-slate-400 uppercase text-[11px] mb-2">Checkpoint Output</h5>
                  <pre className="whitespace-pre-wrap">{JSON.stringify(selectedTask.result_json, null, 2)}</pre>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-16">
              <ListTodo className="w-16 h-16 stroke-1 text-slate-700 mb-3" />
              <p className="text-sm font-semibold text-slate-400">Workspace Execution Desk</p>
              <p className="text-xs text-slate-600 max-w-xs mt-1">
                Select an active task to review its decomposed sub-goals, progress, and runtime artifacts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
