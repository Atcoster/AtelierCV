import crypto from 'node:crypto';
import {
  CareerProfileSchema,
  type CareerProfile,
  type SourceRef,
} from '@/types';
import { extractWorkMode } from '../lossless-capture';
import type { AiExtractedProfile } from './schema';

export function makeEnhancerId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function mapAiExtractedToProfile(
  extracted: AiExtractedProfile,
  baseProfile: CareerProfile,
  aiSourceRef: SourceRef,
): CareerProfile {
  return CareerProfileSchema.parse({
    personalDetails: {
      ...baseProfile.personalDetails,
      location: baseProfile.personalDetails.location || extracted.location,
    },
    headline: extracted.headline,
    summary: extracted.summary,
    workExperience: (extracted.workExperience ?? []).map((item) => {
      const locMode = extractWorkMode(item.location);
      const fallbackMode = extractWorkMode(
        [item.location, item.role, item.company, item.summary, ...item.highlights].join(' '),
      );
      return {
        id: makeEnhancerId('exp'),
        company: item.company,
        role: item.role,
        location: locMode.cleaned,
        workMode: item.workMode || locMode.workMode || fallbackMode.workMode || '',
        employmentType: item.employmentType || 'Full-time',
        startDate: item.startDate,
        endDate: item.endDate,
        isCurrent: item.isCurrent,
        summary: item.summary,
        highlights: item.highlights,
        technologies: item.technologies,
        metrics: item.metrics,
        sourceRefs: [aiSourceRef],
      };
    }),
    education: extracted.education.map((item) => ({
      id: makeEnhancerId('edu'),
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      location: item.location,
      startDate: item.startDate,
      endDate: item.endDate,
      gpaOrGrade: item.gpaOrGrade,
      honors: item.honors,
      coursework: item.coursework,
      sourceRefs: [aiSourceRef],
    })),
    skills: extracted.skills.map((item) => ({
      id: makeEnhancerId('sk'),
      name: item.name,
      category: item.category || 'Core',
      proficiency: 'proficient' as const,
      sourceRefs: [aiSourceRef],
    })),
    certifications: extracted.certifications.map((item) => ({
      id: makeEnhancerId('cert'),
      name: item.name,
      issuer: item.issuer,
      issueDate: item.issueDate,
      expiryDate: item.expiryDate,
      credentialId: item.credentialId,
      credentialUrl: '',
      sourceRefs: [aiSourceRef],
    })),
    languages: extracted.languages.map((item) => ({
      id: makeEnhancerId('lang'),
      language: item.language,
      proficiency: item.proficiency,
      cefrLevel: item.cefrLevel,
      sourceRefs: [aiSourceRef],
    })),
    projects: extracted.projects.map((item) => ({
      id: makeEnhancerId('proj'),
      name: item.name,
      role: item.role,
      organization: item.organization,
      startDate: item.startDate,
      endDate: item.endDate,
      url: item.url,
      summary: item.summary,
      highlights: item.highlights,
      technologies: item.technologies,
      sourceRefs: [aiSourceRef],
    })),
    volunteer: extracted.volunteer.map((item) => ({
      id: makeEnhancerId('vol'),
      organization: item.organization,
      role: item.role,
      cause: item.cause,
      startDate: item.startDate,
      endDate: item.endDate,
      summary: item.summary,
      highlights: [],
      sourceRefs: [aiSourceRef],
    })),
    interests: extracted.interests.map((label) => ({
      id: makeEnhancerId('int'),
      label,
    })),
    strengths: extracted.strengths.map((s) => ({
      id: makeEnhancerId('str'),
      title: s.title,
      description: s.description,
      icon: 'sparkles' as const,
      sourceRefs: [aiSourceRef],
    })),
    keyAchievements: extracted.keyAchievements.map((a) => ({
      id: makeEnhancerId('ach'),
      title: a.title,
      metric: a.metric,
      description: a.description,
      icon: 'trophy' as const,
      sourceRefs: [aiSourceRef],
    })),
    sources: [aiSourceRef],
  });
}

export function preserveBasePersonalDetails(
  merged: CareerProfile,
  baseProfile: CareerProfile,
): CareerProfile['personalDetails'] {
  return {
    ...merged.personalDetails,
    fullName: baseProfile.personalDetails.fullName || merged.personalDetails.fullName,
    email: baseProfile.personalDetails.email || merged.personalDetails.email,
    phone: baseProfile.personalDetails.phone || merged.personalDetails.phone,
    linkedinUrl: baseProfile.personalDetails.linkedinUrl || merged.personalDetails.linkedinUrl,
    githubUrl: baseProfile.personalDetails.githubUrl || merged.personalDetails.githubUrl,
    website: baseProfile.personalDetails.website || merged.personalDetails.website,
  };
}
