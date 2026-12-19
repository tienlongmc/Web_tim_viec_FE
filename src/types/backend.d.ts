export interface IBackendRes<T> {
  error?: string | string[];
  message: string;
  statusCode: number | string;
  data?: T;
}

export interface IModelPaginate<T> {
  meta: {
    current: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  result: T[];
}

export interface IAccount {
  access_token: string;
  user: {
    _id: string;
    email: string;
    name: string;
    age: number;
    address: string;
    company: {
      _id: string;
      name: string;
    };
    role: {
      _id: string;
      name: string;
    };
    permissions: {
      _id: string;
      name: string;
      apiPath: string;
      method: string;
      module: string;
    }[];
    avatar: string;
    connected?: string[];
  };
}

export interface IGetAccount extends Omit<IAccount, "access_token"> {}

export interface ICompany {
  _id?: string;
  name?: string;
  address?: string;
  logo: string;
  description?: string;
  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IUser {
  _id?: string;
  name: string;
  email: string;
  password?: string;
  age: number;
  gender: string;
  address: string;
  role?: {
    _id: string;
    name: string;
  };

  company?: {
    _id: string;
    name: string;
  };
  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IJob {
  _id?: string;
  name: string;
  skills: string[];
  company?: {
    _id: string;
    name: string;
    logo?: string;
  };
  location: string;
  salary: number;
  /** Khoảng lương (VND). BE go-live/optimize */
  salaryMin?: number;
  salaryMax?: number;
  salaryNegotiable?: boolean;
  /** Số năm kinh nghiệm tối thiểu */
  experience?: number;
  workType?: "FULL_TIME" | "PART_TIME" | "REMOTE" | "INTERN" | "FREELANCE" | string;
  category?: string;
  /** HTML, chỉ có ở GET /jobs/:id */
  benefits?: string;
  requirements?: string;
  slug?: string;
  quantity: number;
  level: string;
  description: string;
  startDate: Date | string;
  endDate: Date | string;
  isActive: boolean;

  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IResume {
  _id?: string;
  email: string;
  userId: string;
  url: string;
  status: string;
  companyId:
    | string
    | {
        _id: string;
        name: string;
        logo: string;
      };
  jobId:
    | string
    | {
        _id: string;
        name: string;
      };
  history?: {
    status: string;
    updatedAt: Date;
    updatedBy: { _id: string; email: string };
  }[];
  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IPermission {
  _id?: string;
  name?: string;
  apiPath?: string;
  method?: string;
  module?: string;

  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IRole {
  _id?: string;
  name: string;
  description: string;
  isActive: boolean;
  permissions: IPermission[] | string[];

  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ISubscribers {
  _id?: string;
  name?: string;
  email?: string;
  skills: string[];
  createdBy?: string;
  isDeleted?: boolean;
  deletedAt?: boolean | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICvItem {
  name: string;
  url: string;
}

/** GET/PATCH /api/v1/users/profile */
export interface IUserProfile {
  _id?: string;
  name: string;
  email?: string;
  age?: number;
  gender?: string;
  address?: string;
  phone?: string;
  avatar?: string;
  skills?: string[];
  experience?: string;
  education?: string;
  expectedSalary?: number;
  cvs?: ICvItem[];
}

export interface IJobSuggest {
  _id: string;
  name: string;
  slug?: string;
}
