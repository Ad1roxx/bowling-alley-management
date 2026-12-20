import { NavLink, Route, Routes } from "react-router-dom";
import PinLogo from "./components/PinLogo";
import LanesPage from "./pages/LanesPage";
import NewBookingPage from "./pages/NewBookingPage";
import SchedulePage from "./pages/SchedulePage";

function NotFoundPage() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>Use the menu above to pick a page.</p>
    </section>
  );
}

function App() {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <span className="brand">
            <PinLogo className="brand-logo" />
            Bowling Alley Manager
          </span>
          <nav>
            <NavLink to="/" end>
              Lanes
            </NavLink>
            <NavLink to="/bookings/new">New Booking</NavLink>
            <NavLink to="/schedule">Schedule</NavLink>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<LanesPage />} />
          <Route path="/bookings/new" element={<NewBookingPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
