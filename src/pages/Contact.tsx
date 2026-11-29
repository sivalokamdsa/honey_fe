import { useEffect, useState, type ChangeEvent } from "react";
import {
  fetchContactStates,
  type ContactState,
} from "../api/contacts";
import { ApiError } from "../api/registrations";
import Header from "../components/Header";
import SiteNav from "../components/SiteNav";
import { contactStates as dummyStates } from "../data/contacts";
import "./Contact.css";

export default function Contact() {
  // null = still loading from the API.
  const [states, setStates] = useState<ContactState[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stateName, setStateName] = useState("");
  const [officeId, setOfficeId] = useState("");

  // Use the API data when it has any states. If the request fails or returns
  // nothing, show the dummy data in development only. Production shows an
  // error instead, so placeholder addresses never reach customers.
  useEffect(() => {
    const controller = new AbortController();

    function fallback(message: string) {
      if (import.meta.env.DEV) {
        setStates(dummyStates);
      } else {
        setLoadError(message);
        setStates([]);
      }
    }

    fetchContactStates(controller.signal)
      .then((data) => {
        if (data.length > 0) setStates(data);
        else fallback("No contact details are available right now.");
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        fallback(
          err instanceof ApiError
            ? err.message
            : "Could not load contact details.",
        );
      });
    return () => controller.abort();
  }, []);

  const list = states ?? [];
  const offices = list.find((s) => s.name === stateName)?.offices ?? [];
  const office = offices.find((o) => o.id === officeId);

  // A different state has different locations, so clear the old choice.
  function onStateChange(e: ChangeEvent<HTMLSelectElement>) {
    setStateName(e.target.value);
    setOfficeId("");
  }

  return (
    <>
      <SiteNav />
      <Header>
        <p className="tag">మమ్మల్ని సంప్రదించండి · Contact Us</p>
      </Header>

      <main>
        <section className="contact-card">
          {loadError && <div className="form-error">{loadError}</div>}

          <div className="contact-selects">
            <div className="contact-field">
              <label htmlFor="contact-state">రాష్ట్రం · State</label>
              <select
                id="contact-state"
                value={stateName}
                onChange={onStateChange}
                disabled={states === null || loadError !== null}
              >
                <option value="">
                  {states === null ? "Loading…" : "Select a state"}
                </option>
                {list.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field">
              <label htmlFor="contact-location">ప్రాంతం · Location</label>
              <select
                id="contact-location"
                value={officeId}
                onChange={(e) => setOfficeId(e.target.value)}
                disabled={offices.length === 0}
              >
                <option value="">
                  {stateName ? "Select a location" : "Choose a state first"}
                </option>
                {offices.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="contact-address" aria-live="polite">
            {office ? (
              <>
                <h2>{office.name}</h2>
                <p>
                  <span className="contact-label">చిరునామా · Address</span>
                  <br />
                  {office.address}
                </p>
                {office.phone && (
                  <p>
                    <span className="contact-label">ఫోన్ · Phone</span>
                    <br />
                    <a href={`tel:${office.phone.replace(/[^+\d]/g, "")}`}>
                      {office.phone}
                    </a>
                  </p>
                )}
                {office.email && (
                  <p>
                    <span className="contact-label">ఈమెయిల్ · Email</span>
                    <br />
                    <a href={`mailto:${office.email}`}>{office.email}</a>
                  </p>
                )}
              </>
            ) : (
              <p className="contact-muted">
                {states === null
                  ? "Loading locations…"
                  : "Select a state and location to see the address."}
              </p>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
