export type CustomerSession = {
  id:string; name:string; phone:string; email?:string|null; orderCount:number;
  orders:{id:string;number:string;status:string;total:string;placedAt:string}[];
};
