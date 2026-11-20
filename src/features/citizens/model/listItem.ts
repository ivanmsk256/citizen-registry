import type { Citizen, ListItem } from "./schema";

/** Краткая запись страницы списка, получаемая из сохранённой карточки. */
export function toListItem(citizen: Citizen): ListItem {
  const {
    lastName,
    firstName,
    middleName,
    birthDate,
    gender,
    citizenshipCountryCode,
  } = citizen.basic;

  return {
    id: citizen.id,
    registeredAt: citizen.registeredAt,
    lastName,
    firstName,
    middleName,
    birthDate,
    gender,
    citizenshipCountryCode,
    residenceCountryCode: citizen.contacts.residenceCountryCode,
    region: citizen.contacts.region,
    locality: citizen.contacts.locality,
  };
}
