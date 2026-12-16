'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Play, 
  Target, 
  Zap, 
  BookOpen, 
  Flame, 
  FileText, 
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { DailyStudyPlan, DailyStudyTask } from '@/lib/utils/dailyStudyPlan';
import { supabase } from '@/lib/supabase/client';

interface TodaysTargetCardProps {
  plan: DailyStudyPlan;
  userId?: string;
  onTaskToggle?: (taskId: string, completed: boolean) => void;
}

const ICON_MAP = {
  Play: Play,
  Target: Target,
  Zap: Zap,
  BookOpen: BookOpen,
  Flame: Flame,
  FileText: FileText,
  RotateCcw: RotateCcw,
  AlertTriangle: Target,
};

export function TodaysTargetCard({ plan, userId, onTaskToggle }: TodaysTargetCardProps) {
  const [tasks, setTasks] = useState<DailyStudyTask[]>(plan.tasks);

  useEffect(() => {
    setTasks(plan.tasks);
  }, [plan.tasks]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAllCompleted = totalCount > 0 && completedCount === totalCount;

  const handleToggle = async (task: DailyStudyTask) => {
    const nextCompleted = !task.completed;

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t))
    );

    if (onTaskToggle) {
      onTaskToggle(task.id, nextCompleted);
    }

    if (userId) {
      try {
        await supabase.from('daily_study_plan_tasks').upsert(
          {
            user_id: userId,
            plan_date: plan.planDate,
            task_key: task.id,
            task_type: task.category,
            completed: nextCompleted,
            completed_at: nextCompleted ? new Date().toISOString() : null,
          },
          { onConflict: 'user_id,plan_date,task_key' }
        );
      } catch (err) {
        console.error('Failed to sync task completion:', err);
      }
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-4 sm:p-8 space-y-5 sm:space-y-6">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4 sm:pb-6">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 mr-1" />
              Today&apos;s Target
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {plan.primaryExamName} Focus
            </span>
          </div>
          <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
            Your plan for today
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            A calibrated daily preparation checklist built around your target exam and weak areas.
          </p>
        </div>

        {/* Headline Progress Counters */}
        <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-3 sm:px-4 shrink-0">
          <div className="space-y-1 text-right">
            <div className="flex items-center justify-end space-x-2">
              <span className="text-xs font-black text-slate-900">
                {completedCount} / {totalCount} Completed
              </span>
              <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                ~{plan.totalPlannedMinutes} min
              </span>
            </div>
            {/* Progress Track */}
            <div className="w-36 sm:w-44 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  isAllCompleted
                    ? 'bg-emerald-500'
                    : 'bg-gradient-to-r from-brand-500 to-indigo-600'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
              isAllCompleted
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                : 'bg-brand-100 text-brand-700 border border-brand-200'
            }`}
          >
            {isAllCompleted ? <Check className="w-5 h-5" /> : `${progressPct}%`}
          </div>
        </div>
      </div>

      {/* Celebratory Banner on 100% Completion */}
      {isAllCompleted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center space-x-3 text-emerald-800 text-xs sm:text-sm animate-in fade-in">
          <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <p className="font-extrabold text-emerald-900">All targets completed for today!</p>
            <p className="text-emerald-700">
              Outstanding consistency. Your daily discipline builds competitive rank.
            </p>
          </div>
        </div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {tasks.map((task) => {
          const IconComponent = ICON_MAP[task.iconName] || Target;
          const isContinue = task.category === 'continue';
          const isPriority = task.category === 'priority';

          return (
            <div
              key={task.id}
              className={`group flex flex-row items-center justify-between p-3 sm:p-4 rounded-2xl border transition-all gap-3 sm:gap-4 ${
                task.completed
                  ? 'bg-slate-50/70 border-slate-200/60 opacity-80'
                  : isContinue
                  ? 'bg-amber-50/50 border-amber-300/80 hover:border-amber-400 shadow-sm'
                  : isPriority
                  ? 'bg-rose-50/30 border-rose-200 hover:border-rose-300'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              {/* Left: Checkbox + Icon + Details */}
              <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
                {/* Checkbox Button */}
                <button
                  type="button"
                  onClick={() => handleToggle(task)}
                  className="text-slate-400 hover:text-brand-600 focus:outline-none transition-colors shrink-0"
                  title={task.completed ? 'Mark incomplete' : 'Mark completed'}
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-50" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300 group-hover:text-brand-500" />
                  )}
                </button>

                {/* Category Icon */}
                <div
                  className={`hidden sm:flex w-9 h-9 rounded-xl items-center justify-center shrink-0 ${
                    task.completed
                      ? 'bg-slate-200 text-slate-500'
                      : isContinue
                      ? 'bg-amber-500 text-white shadow-sm'
                      : isPriority
                      ? 'bg-rose-500/10 text-rose-600 border border-rose-200'
                      : 'bg-brand-50 text-brand-600 border border-brand-100'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                </div>

                {/* Titles & Metadata */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <span
                      className={`text-[13px] sm:text-sm font-bold leading-snug line-clamp-2 sm:truncate ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.badge && (
                      <span
                        className={`hidden sm:inline text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isContinue
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : isPriority
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {task.badge}
                      </span>
                    )}
                  </div>
                  <p className="sm:hidden text-[11px] text-slate-400 font-semibold mt-0.5">
                    ~{task.estimatedMinutes} min{task.badge ? ` · ${task.badge}` : ''}
                  </p>
                  {task.subtitle && (
                    <p className="hidden sm:block text-xs text-slate-500 truncate mt-0.5">
                      {task.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Estimated Time & Action CTA */}
              <div className="flex items-center justify-end space-x-3 shrink-0">
                <div className="hidden sm:flex items-center space-x-1 text-xs text-slate-400 font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>~{task.estimatedMinutes} min</span>
                </div>

                <Link
                  href={task.href}
                  className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    task.completed
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : isContinue
                      ? 'bg-amber-500 hover:bg-amber-600 text-white'
                      : isPriority
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-brand-600 hover:bg-brand-700 text-white'
                  }`}
                >
                  <span className="hidden sm:inline">{task.actionLabel}</span>
                  <span className="sm:hidden">{task.actionLabel.split(' ')[0]}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
