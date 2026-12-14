import type { Messages } from './en';
import common from '../locales/nl/common.json';
import documents from '../locales/nl/documents.json';
import coverLetters from '../locales/nl/coverLetters.json';
import editor from '../locales/nl/editor.json';
import onboardingProfile from '../locales/nl/onboardingProfile.json';
import studioTemplates from '../locales/nl/studioTemplates.json';

export const nl: Messages = {
  ...common,
  ...documents,
  ...coverLetters,
  ...editor,
  ...onboardingProfile,
  ...studioTemplates,
};
