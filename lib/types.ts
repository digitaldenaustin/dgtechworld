export type ProductStatus = "draft"|"pending_verification"|"available"|"pending"|"sold"|"reserved"|"testing"|"repair"|"parts_only"|"not_listed"|"archived";
export interface Product {
  id: string; slug: string; title: string; shortTitle: string;
  category: string; brand: string; model?: string; storage?: string; color?: string;
  condition: string; status: ProductStatus; isPublished: boolean;
  summary: string; description?: string;
  highlights: string[]; included: string[]; notes: string[];
  defects?: string; testingNotes?: string; batteryHealth?: string;
  carrierLock?: string; activationLock?: string; accessories?: string; boxIncluded?: boolean;
  images: string[];            // display URLs (signed when from private storage)
  imagePaths?: string[];       // authoritative storage paths / external URLs
  // private (admin only; absent from public view)
  serialImeiPrivate?: string; purchaseDate?: string; purchaseCost?: number|null;
  purchaseSource?: string; supplier?: string;
  repairCost?: number; accessoriesCost?: number; transportCost?: number; advertisingCost?: number;
  expectedPrice?: number|null; minimumPrice?: number|null;
  price: number|null; compareAtPrice?: number|null;
  stock?: number; featured?: boolean;
  specs?: Record<string,string>;
  listingDate?: string; soldDate?: string;
  privateNotes?: string; createdAt?: string; isTestData?: boolean;
  source?: string; originalListingDate?: string; externalListingUrl?: string;
  costVerified?: boolean; availabilityVerified?: boolean;
}
export interface Sale { id:string; productId?:string; productTitle:string; customerName?:string;
  saleDate:string; platform:string; salePrice:number; fees:number; shippingCost:number;
  tax?:number; packagingCost:number; otherExpenses:number; costBasis:number; notes?:string; isTestData?:boolean }
export interface Expense { id:string; date:string; category:string; vendor?:string; amount:number; productId?:string; saleId?:string; notes?:string; isTestData?:boolean }
export interface Customer { id:string; name:string; contactPreference?:string; contactValue?:string;
  interests?:string; consent:boolean; referralSource?:string; status:string; notes?:string; isTestData?:boolean }
export interface AdSpend { id:string; date:string; platform:string; campaign?:string; amount:number;
  impressions?:number; clicks?:number; messages?:number; qualifiedInquiries?:number;
  salesAttributed?:number; revenueAttributed?:number; notes?:string; isTestData?:boolean }
export interface Purchase { id:string; productId?:string; productTitle:string; date:string;
  cost:number; source?:string; supplier?:string; notes?:string; isTestData?:boolean }
export const CATEGORIES = ["Phones","Gaming","Cameras","Laptops","VR","Wearables","Tablets","Audio","Drones","Computers","Other"];
export const STATUSES: ProductStatus[] = ["draft","pending_verification","available","pending","sold","reserved","testing","repair","parts_only","not_listed","archived"];

export interface PlatformListing { id:string; productId:string; channel:string;
  url?:string; listPrice?:number|null; status:string; listedDate?:string;
  views?:number; saves?:number; inquiries?:number; promoUntil?:string; soldDate?:string; notes?:string }
export interface MarketingCampaign { id:string; name:string; platform:string;
  objective?:string; status:string; startDate?:string; endDate?:string;
  plannedBudget:number; notes?:string }
export interface Inquiry { id:string; kind:"sell"|"pickup"; name:string;
  email?:string; phone?:string; subject:string; message?:string;
  status:string; createdAt?:string ;photos?:string[]}
