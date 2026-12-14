import {
  createCv,
  duplicateCv,
  getCvById,
  listCvsByUser,
  removeCv,
  updateCv,
} from './cvs/documents';
import {
  createCvVersion,
  listCvVersions,
  restoreCvVersion,
} from './cvs/versions';

export const cvsRepo = {
  listByUser: listCvsByUser,
  getById: getCvById,
  create: createCv,
  duplicate: duplicateCv,
  update: updateCv,
  remove: removeCv,
  createVersion: createCvVersion,
  listVersions: listCvVersions,
  restoreVersion: restoreCvVersion,
};
