// Dummy contact directory. The /contact page uses this only when the API
// (GET /api/v1/contacts, see src/api/contacts.ts) returns no states or fails.
// Shape matches the API types. Ids must be unique across the whole list.
//
// NOTE: every value below is a PLACEHOLDER. Replace with real details.

import type { ContactState } from "../api/contacts";

export const contactStates: ContactState[] = [
  {
    name: "Andhra Pradesh",
    offices: [
      {
        id: "ap-location-1",
        name: "Tenali",
        address: "Tenali: door no., street, town, district, PIN code",
      },
      {
        id: "ap-location-2",
        name: "Amartaluru",
        address: "Amartaluru: door no., street, town, district, PIN code",
      },
      {
        id: "ap-location-3",
        name: "Palakollu",
        address: "Palakollu: door no., street, town, district, PIN code",
      },
      {
        id: "ap-location-4",
        name: "Cheybrolu",
        address: "Cheybrolu: door no., street, town, district, PIN code",
      },
    ],
  },
  {
    name: "Karnataka",
    offices: [
      {
        id: "ka-location-1",
        name: "Bangalore",
        address: "Bangalore: door no., street, town, district, PIN code",
      },
    ],
  },
  {
    name: "Tamilnadu",
    offices: [
      {
        id: "tn-location-1",
        name: "Chennai",
        address: "Chennai: door no., street, town, district, PIN code",
      },
    ],
  },
  {
    name: "Telangana",
    offices: [
      {
        id: "tg-location-1",
        name: "Hyderabad",
        address: "Hyderabad: door no., street, town, district, PIN code",
      },
    ],
  },
];
