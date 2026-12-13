import { NextRequest,NextResponse } from "next/server";
import { metricRepo, videoRepo } from "@/lib/db/repositories";
import { safeError } from "@/lib/utils";

function optionalNumber(value: unknown, label: string, integer = false): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || (integer && !Number.isInteger(parsed))) {
    throw new Error(`${label} harus berupa ${integer ? "bilangan bulat " : "angka "}nol atau lebih`);
  }
  return parsed;
}

export async function GET(_request:Request,context:{params:Promise<{id:string}>}) {
  const {id}=await context.params;
  return NextResponse.json(metricRepo.forVideo(id));
}

export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}) {
  try {
    const {id}=await context.params;
    if (!videoRepo.get(id)) return NextResponse.json({error:"Video tidak ditemukan"},{status:404});
    const body=await request.json() as Record<string, unknown>;
    const input = {
      views: optionalNumber(body.views,"Views",true), likes: optionalNumber(body.likes,"Likes",true),
      comments: optionalNumber(body.comments,"Comments",true), shares: optionalNumber(body.shares,"Shares",true),
      followers: optionalNumber(body.followers,"Followers",true), orders: optionalNumber(body.orders,"Orders",true),
      gmv: optionalNumber(body.gmv,"GMV"), postedAt: typeof body.postedAt === "string" ? body.postedAt : null,
    };
    if (Object.entries(input).every(([key,value]) => key === "postedAt" || value === null)) {
      return NextResponse.json({error:"Isi minimal satu metrik"},{status:400});
    }
    return NextResponse.json({id:metricRepo.add(id,input)},{status:201});
  } catch (error) {
    return NextResponse.json({error:safeError(error)},{status:400});
  }
}
