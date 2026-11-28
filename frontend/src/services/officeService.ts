import { api } from "./api";
import type { Office } from "../types";

export const officeService = {
  listWards: () => api.get<Office[]>("/api/offices?type=WARD"),
};
