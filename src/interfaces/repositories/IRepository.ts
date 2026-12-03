export interface IRepository<TDomain, TCreate = Partial<TDomain>, TUpdate = Partial<TDomain>> {
  create(data: TCreate): Promise<TDomain>;
  findById(id: string): Promise<TDomain | null>;
  updateById(id: string, data: TUpdate): Promise<TDomain | null>;
  deleteById(id: string): Promise<boolean>;
}
