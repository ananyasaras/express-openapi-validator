import { SerDes, SerDesSingleton } from './types';

export const dateTime : SerDesSingleton = new SerDesSingleton({
  format : 'date-time',
  serialize: (d: unknown) => {
    return (d as Date) && (d as Date).toISOString();
  },
  deserialize: (s: string) => {
    return new Date(s);
  }
});

export const date : SerDesSingleton = new SerDesSingleton({
  format : 'date',
  serialize: (d: unknown) => {
    return (d as Date) && (d as Date).toISOString().split('T')[0];
  },
  deserialize: (s: string) => {
    return new Date(s);
  }
});

export const defaultSerDes : SerDes[] = [
  date.serializer,
  dateTime.serializer
];
