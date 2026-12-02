export interface PropertyFloorDTO {
  id: string;
  buildingId: string;
  floorNo: number;
  name: string | null;
  _count: {
    rooms: number;
  };
}

export interface PropertyBuildingDTO {
  id: string;
  propertyId: string;
  name: string;
  description: string | null;
  floors: PropertyFloorDTO[];
  _count: {
    rooms: number;
  };
}

export interface PropertyItemDTO {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  buildings: PropertyBuildingDTO[];
  _count: {
    rooms: number;
    roomCategories: number;
    users: number;
  };
}
