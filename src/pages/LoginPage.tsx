import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Shield, Landmark, User, Building2 } from 'lucide-react';
import { BrandMark } from '../components/shared/Primitives';
import { ROLE_PROFILES } from '../data/demoData';
import { useBhuSetu } from '../context/BhuSetuContext';
import { UserRole } from '../types/bhusetu';

const ROLE_ICONS: Record<UserRole, React.FC<{ className?: string; strokeWidth?: number }>> = {
  admin: Shield,
  officer: Landmark,
  citizen: User,
  agency: Building2,
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setRole } = useBhuSetu();

  const handleSelectRole = (role: UserRole) => {
    setRole(role, true);
    navigate(role === 'citizen' ? '/citizen' : '/app');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Left Editorial Context Panel */}
      <div className="lg:w-[44%] bg-[#0B1524] text-[#FAF9F6] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <Link to="/" className="inline-block">
            <BrandMark dark />
          </Link>
          <div className="mt-14 lg:mt-24 max-w-md">
            <p className="text-[12.5px] font-medium text-[#7DD3C4] mb-4">Role-Based Demo Access</p>
            <h1 className="font-display text-[clamp(1.9rem,3vw,2.7rem)] font-bold tracking-[-0.025em] leading-[1.12] [text-wrap:balance]">
              Experience BhuSetu from every stakeholder perspective.
            </h1>
            <p className="mt-5 text-[15px] leading-[1.68] text-[#CBD5E1]">
              Select any role on the right to enter its tailored dashboard, navigation permissions, and live demo
              workflow. You can switch roles anytime inside the workspace.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 text-[12.5px] text-[#94A3B8] space-y-1">
          <p className="text-[#E2E8F0] font-medium">Demo Mode — No password required</p>
          <p>Sample data covers Lucknow & Gorakhpur pilot corridors in Uttar Pradesh.</p>
        </div>
      </div>

      {/* Right Stakeholder Selection Panel */}
      <div className="flex-1 p-6 sm:p-12 lg:p-16 flex flex-col justify-center">
        <div className="max-w-xl w-full mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#5A6577] hover:text-[#0B1524] transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to overview
          </Link>

          <h2 className="font-display text-[26px] font-bold tracking-tight text-[#0B1524]">
            Choose a stakeholder workspace
          </h2>
          <p className="text-[14px] text-[#5A6577] mt-1.5">
            Each role loads curated actions, metrics, and parcel visibility scoped to its responsibilities.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3.5">
            {(['admin', 'officer', 'citizen', 'agency'] as UserRole[]).map((roleKey, idx) => {
              const profile = ROLE_PROFILES[roleKey];
              const Icon = ROLE_ICONS[roleKey];
              return (
                <motion.button
                  key={roleKey}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: idx * 0.05 }}
                  onClick={() => handleSelectRole(roleKey)}
                  className="group w-full text-left bg-white border border-[#0B1524]/10 hover:border-[#0F6B5C] rounded-xl p-5 transition-all hover:shadow-[0_12px_32px_-16px_rgba(11,21,36,0.14)] flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#F4F2EC] group-hover:bg-[#ECF5F3] text-[#0B1524] group-hover:text-[#0F6B5C] flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-5 h-5" strokeWidth={1.7} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-[15.5px] font-bold text-[#0B1524]">{profile.label}</p>
                      <p className="text-[12.5px] text-[#0F6B5C] font-medium mt-0.5">
                        {profile.name} · {profile.jurisdiction}
                      </p>
                      <p className="text-[13px] text-[#5A6577] mt-1.5 leading-snug">{profile.description}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F6B5C] group-hover:translate-x-0.5 transition-all mt-1 shrink-0" />
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
