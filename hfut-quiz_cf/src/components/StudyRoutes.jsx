import { Navigate, useLocation, useOutletContext } from 'react-router-dom';
import { legacySquareDestination } from '../utils/studyNavigation.js';
export function StudyHomeRoute() {
  const { home } = useOutletContext();
  const { search } = useLocation();
  const legacy = legacySquareDestination(search);
  return legacy ? <Navigate to={legacy} replace /> : home;
}
export function BankSquareRoute() {
  return useOutletContext().square;
}
