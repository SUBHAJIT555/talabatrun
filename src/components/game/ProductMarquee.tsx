"use client";

import { himalayaProduct, MARQUEE_PRODUCTS } from "@/lib/himalaya";

export function ProductMarquee() {
  const strip = [...MARQUEE_PRODUCTS, ...MARQUEE_PRODUCTS];

  return (
    <div className="pointer-events-none absolute inset-x-[4%] bottom-[1.8%] z-20 h-[11%]">
      <img
        src={himalayaProduct("Product Frame.svg")}
        alt=""
        className="absolute inset-0 h-full w-full"
      />
      <div className="absolute inset-[6%] overflow-hidden rounded-[1.6cqh]">
        <div className="product-marquee-track flex h-full w-max items-center gap-[2.4cqw] pr-[2.4cqw]">
          {strip.map((file, index) => (
            <img
              key={`${file}-${index}`}
              src={himalayaProduct(file)}
              alt=""
              className="h-[86%] w-auto shrink-0 object-contain"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
