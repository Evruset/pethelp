import {Equals,IsEmpty,IsIn,IsInt,IsOptional,IsString,IsUUID,Matches,MaxLength,Min,MinLength} from 'class-validator';
export const GUEST_TERMS_VERSION='GUEST_BOOKING_V1';
export class GuestContextDto {
 @IsUUID() clinicId!:string;
 @IsUUID() locationId!:string;
 @IsUUID() serviceId!:string;
 @IsOptional() @IsEmpty() website?:string;
}
export class GuestCreateDto extends GuestContextDto {
 @IsUUID() slotId!:string;
 @IsInt() @Min(1) expectedSlotVersion!:number;
 @IsString() @MinLength(1) @MaxLength(80) contactName!:string;
 @IsString() @Matches(/^\+[1-9]\d{7,14}$/) contactPhone!:string;
 @IsString() @MinLength(1) @MaxLength(80) petName!:string;
 @IsIn(['DOG','CAT','OTHER']) petSpecies!:'DOG'|'CAT'|'OTHER';
 @Equals(true) termsAcknowledged!:boolean;
 @Equals(true) privacyAcknowledged!:boolean;
 @Equals(GUEST_TERMS_VERSION) termsVersion!:string;
}
