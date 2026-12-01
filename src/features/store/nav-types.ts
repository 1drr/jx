/** Shared nav payload types (server layout → client shell components). */
export interface NavCategory {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface NavCategoryGroup {
  category: NavCategory;
  children: NavCategory[];
}
