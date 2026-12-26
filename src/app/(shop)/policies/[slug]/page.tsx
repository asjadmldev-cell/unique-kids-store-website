import { notFound } from 'next/navigation';
import { PolicyPage } from '@/components/storefront/information';
const titles:Record<string,string>={shipping:'Shipping & delivery',returns:'Returns & cancellations',privacy:'Privacy & website terms'};
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return {title:titles[slug]||'Page not found'};}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!titles[slug])notFound();return <PolicyPage slug={slug}/>;}
