
import React from 'react';
import { Clock, MapPin, IndianRupee, ChevronRight } from 'lucide-react';
import { JobPost } from '../types';

interface JobCardProps {
  job: JobPost;
  onClick?: () => void;
}

const JobCard: React.FC<JobCardProps> = ({ job, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-chinar hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-bold text-lg text-slate-800 dark:text-white group-hover:text-chinar">{job.title}</h3>
        <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-full text-xs font-semibold">
          {job.category}
        </span>
      </div>
      <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-2 mb-4">
        {job.description}
      </p>
      
      <div className="flex flex-wrap gap-4 text-slate-400 text-xs mb-4">
        <div className="flex items-center gap-1.5">
          <MapPin size={14} className="text-slate-400" />
          <span>{job.location}, Kashmir</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock size={14} className="text-slate-400" />
          <span>{job.deadline}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-500 px-2 py-0.5 rounded-md font-bold flex items-center">
            <IndianRupee size={12} /> {job.budget.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
        <span className="text-xs text-slate-500">{job.proposalsCount} proposals received</span>
        <button className="text-chinar font-bold text-sm flex items-center gap-1">
          Apply Now <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default JobCard;
