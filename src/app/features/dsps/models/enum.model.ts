export interface EnumValueDto {
  name: string;
  value: number;
}

export interface EnumDefinitionDto {
  enumName: string;
  values: EnumValueDto[];
}

export type TrackStatusName = 'Draft' | 'Submitted' | 'Distributed';
export type DistributionStatusName = 'Pending' | 'Live' | 'Rejected';
export type KnownEnumName = 'TrackStatus' | 'DistributionStatus' | (string & {});
