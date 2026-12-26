import { ProductListing, type ListingFilters } from '@/components/storefront/listing';
export const metadata={title:'Shop toys, baby essentials & more'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const params=await searchParams;const initial:ListingFilters={};
 for(const key of ['q','category','age','sort','budget','collection'] as const){if(typeof params[key]==='string')initial[key]=params[key];}
 return <ProductListing key={JSON.stringify(initial)} initial={initial}/>;
}
