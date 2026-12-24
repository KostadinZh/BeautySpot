export type Service = { name: string; duration: number; price: number };
export type Salon = {
  id: string;
  name: string;
  area: string;
  city: string;
  category: string;
  description: string;
  image: string;
  gallery: string[];
  services: Service[];
  hours: string;
  phone: string;
};
export const demoSalons: Salon[] = [
  {
    id: "atelier-no8",
    name: "Atelier No. 8",
    area: "Капана",
    city: "Пловдив",
    category: "Коса",
    description:
      "Спокойно студио за подстригване, цвят и стайлинг. Този профил съдържа примерни данни за демонстрация.",
    image: "/images/photo-1560066984-138dadb4c035.jpg",
    gallery: [
      "/images/photo-1522337360788-8b13dee7a37e.jpg",
      "/images/photo-1521590832167-7bcbfaa6381f.jpg",
    ],
    services: [
      { name: "Дамско подстригване", duration: 45, price: 25 },
      { name: "Боядисване", duration: 120, price: 55 },
      { name: "Стайлинг", duration: 40, price: 20 },
    ],
    hours: "09:00 – 19:00",
    phone: "+359 888 000 001",
  },
  {
    id: "maison-beaute",
    name: "Maison de Beauté",
    area: "Център",
    city: "Пловдив",
    category: "Маникюр",
    description:
      "Примерен профил на студио за маникюр и педикюр. Информацията и цените са демонстрационни.",
    image: "/images/photo-1604654894610-df63bc536371.jpg",
    gallery: [
      "/images/photo-1610992015732-2449b76344bc.jpg",
      "/images/photo-1516975080664-ed2fc6a32937.jpg",
    ],
    services: [
      { name: "Маникюр с гел лак", duration: 60, price: 18 },
      { name: "Педикюр", duration: 60, price: 22 },
      { name: "Ноктопластика", duration: 90, price: 32 },
    ],
    hours: "10:00 – 20:00",
    phone: "+359 888 000 002",
  },
  {
    id: "studio-olive",
    name: "Studio Olive",
    area: "Тракия",
    city: "Пловдив",
    category: "Грижа за лице",
    description: "Примерен профил за козметични грижи и релаксиращи процедури.",
    image: "/images/photo-1570172619644-dfd03ed5d881.jpg",
    gallery: [
      "/images/photo-1540555700478-4be289fbecef.jpg",
      "/images/photo-1512290923902-8a9f81dc236c.jpg",
    ],
    services: [
      { name: "Почистване на лице", duration: 60, price: 32 },
      { name: "Релаксиращ масаж", duration: 50, price: 28 },
      { name: "Хидратираща терапия", duration: 45, price: 24 },
    ],
    hours: "09:30 – 18:30",
    phone: "+359 888 000 003",
  },
  {
    id: "luna-room",
    name: "Luna Beauty Room",
    area: "Кършияка",
    city: "Пловдив",
    category: "Вежди и мигли",
    description: "Примерен профил за оформяне на вежди и грижа за мигли.",
    image: "/images/photo-1516975080664-ed2fc6a32937.jpg",
    gallery: [
      "/images/photo-1512496015851-a90fb38ba796.jpg",
      "/images/photo-1487412720507-e7ab37603c6f.jpg",
    ],
    services: [
      { name: "Оформяне на вежди", duration: 30, price: 15 },
      { name: "Ламиниране на мигли", duration: 55, price: 28 },
      { name: "Боядисване на вежди", duration: 20, price: 10 },
    ],
    hours: "10:00 – 19:00",
    phone: "+359 888 000 004",
  },
  {
    id: "hair-lab",
    name: "The Hair Lab",
    area: "Център",
    city: "София",
    category: "Коса",
    description: "Примерен софийски профил с услуги за коса и цвят.",
    image: "/images/photo-1521590832167-7bcbfaa6381f.jpg",
    gallery: [
      "/images/photo-1522337360788-8b13dee7a37e.jpg",
      "/images/photo-1560066984-138dadb4c035.jpg",
    ],
    services: [
      { name: "Подстригване", duration: 50, price: 35 },
      { name: "Балеаж", duration: 180, price: 100 },
      { name: "Кератинова терапия", duration: 120, price: 79 },
    ],
    hours: "09:00 – 20:00",
    phone: "+359 888 000 005",
  },
  {
    id: "nude-nail",
    name: "Nude Nail Atelier",
    area: "Лозенец",
    city: "София",
    category: "Маникюр",
    description: "Примерен профил за маникюр с изчистен дизайн.",
    image: "/images/photo-1610992015732-2449b76344bc.jpg",
    gallery: [
      "/images/photo-1604654894610-df63bc536371.jpg",
      "/images/photo-1516975080664-ed2fc6a32937.jpg",
    ],
    services: [
      { name: "Маникюр", duration: 55, price: 22 },
      { name: "Дизайн на нокти", duration: 20, price: 7 },
      { name: "SPA педикюр", duration: 70, price: 30 },
    ],
    hours: "09:00 – 19:30",
    phone: "+359 888 000 006",
  },
];
