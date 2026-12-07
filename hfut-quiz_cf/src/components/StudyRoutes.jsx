import { Navigate, useLocation } from 'react-router-dom';
import { legacySquareDestination } from '../utils/studyNavigation.js';
export function StudyHomeRoute() {
  const { search } = useLocation();
  const legacy = legacySquareDestination(search);
  return legacy ? <Navigate to={legacy} replace /> : null;
}
