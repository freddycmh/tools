import { useState, useEffect, useRef, useCallback } from 'react';
import Navbar from './Navbar.jsx';
import Home from './Home.jsx';
import ConsEmbargo from './ConsEmbargo.jsx';
import PressRelease from './PressRelease.jsx';

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '') || 'home';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => {
      setRoute(read());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const navigate = useCallback((r) => { location.hash = '#/' + r; }, []);
  return [route, navigate];
}

function useToast() {
  const [state, setState] = useState({ msg: '', show: false });
  const timerRef = useRef();
  const toast = useCallback((msg) => {
    setState({ msg, show: true });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setState(s => ({ ...s, show: false })), 1600);
  }, []);
  return [state, toast];
}

function Toast({ msg, show }) {
  return (
    <div
      className={
        "fixed bottom-7 left-1/2 -translate-x-1/2 bg-accent text-[#041612] px-[22px] py-[11px] rounded-[5px] " +
        "font-sans text-[13px] font-semibold pointer-events-none z-[100] shadow-toast transition-all duration-[250ms] " +
        (show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5")
      }
    >
      {msg}
    </div>
  );
}

export default function App() {
  const [route, navigate] = useRoute();
  const [toastState, toast] = useToast();

  return (
    <>
      <Navbar route={route} navigate={navigate} />
      {route === 'home' && <Home navigate={navigate} />}
      {route === 'cons-embargo' && <ConsEmbargo navigate={navigate} toast={toast} />}
      {route === 'press-release' && <PressRelease navigate={navigate} toast={toast} />}
      <Toast msg={toastState.msg} show={toastState.show} />
    </>
  );
}
