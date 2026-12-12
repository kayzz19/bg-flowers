export const storeCity = 'Богородск';
const leninaAddress = 'улица Ленина, 270';
const googleQuery = encodeURIComponent(
  `${leninaAddress}, ${storeCity}, Нижегородская область`,
);

export const stores = [
  {
    id: 'lenina',
    address: leninaAddress,
    phone: '+7 (950) 366-27-27',
    mapProvider: 'Google Карты',
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${googleQuery}`,
    mapEmbedUrl:
      'https://maps.google.com/maps?q=56.107411,43.524895&z=17&hl=ru&output=embed',
  },
  {
    id: 'microdistrict-2',
    address: '2-й микрорайон, 1Б',
    phone: '+7 (950) 377-27-27',
    mapProvider: 'Google Карты',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=56.101588%2C43.478756',
    mapEmbedUrl:
      'https://maps.google.com/maps?q=56.101588,43.478756&z=17&hl=ru&output=embed',
  },
] as const;

export const storeOpeningHours = 'Круглосуточно';
