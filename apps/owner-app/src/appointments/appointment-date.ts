import {timezoneLabel} from '@/ui/product-display';
export const appointmentDate = (value: string, timezone='UTC') => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',timeZone:timezone }).format(new Date(value))+' · '+timezoneLabel(timezone);
