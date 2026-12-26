//
//  iamngoni.dev
//  Products.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The nine products. Each one stands on a piece of the wall, and its last 52 weeks are the pattern in it. */
import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties } from "react";
import { rowsOfProducts, type Product } from "~/lib/products";
import { linksOf, projects } from "~/lib/projects";
import { toothHeight } from "~/pencil/measure";
import type { RuinPlan } from "~/pencil/makers/ruin";
import type { Place } from "~/pencil/stage";
import { Attach, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Title } from "../pencil/Title";
import { WeekBand } from "../pencil/WeekBand";
import { Shown } from "../project/Shown";
import { Rocks } from "../zimbabwe/Rocks";

export function Products() {
  const all = `All ${projects.length} projects`;
  return (
    <section aria-labelledby="products">
      <Drawing as="div" className="px-edge pt-20 lg:pt-[calc(33*var(--u))]">
        <div className="relative z-[1] lg:flex lg:items-baseline lg:justify-between">
          <Title id="products" big={64} small={45} perch={[0, 0.52]}>
            Nine products
          </Title>
          <Link to="/code" className="link reach ring-focus hidden lg:inline-block">
            {all}
          </Link>
        </div>
        <p className="relative z-[1] mt-2.5 max-w-[340px] print:hidden lg:mt-3 lg:max-w-[430px]">
          Stacked like the Balancing Rocks at Epworth. Press one and it takes you to the product.
        </p>
        <Rocks className="-mx-edge mt-6 lg:mt-[calc(-90*var(--u))]" />
        <p className="mt-10 max-w-[340px] text-[16px] text-soft lg:mt-[calc(40*var(--u))] lg:max-w-[520px] lg:text-[17px]">
          The zigzag in each wall is the last 52 weeks of what stands on it: the higher a tooth, the more I
          committed.
        </p>
      </Drawing>
      {rowsOfProducts.map((row, i) => (
        <Row key={row[0].project.id} row={row} number={i} />
      ))}
      <p className="px-edge pt-10 lg:hidden">
        <Link to="/code" className="link reach ring-focus">
          {all}
        </Link>
      </p>
    </section>
  );
}

/** How high the teeth stand in a wall, on a wide screen and on a phone. */
const HIGH = [0.9, 1] as const;
/** The number of every product, for the side that its wall comes from on a phone. */
const NUMBER = new Map(rowsOfProducts.flat().map((product, i) => [product, i]));

function Row({ row, number }: { row: readonly Product[]; number: number }) {
  const alone = row.length === 1;
  // Those that have a wall for themselves come from the left and the right in turn
  const right = rowsOfProducts.slice(0, number).filter(({ length }) => length === 1).length % 2 === 1;
  const highest = Math.max(...row.flatMap(({ weeks }) => weeks));
  return (
    <Drawing
      as="div"
      className={`px-edge pt-14 lg:pt-[calc(84*var(--u))] ${alone ? "" : "lg:grid lg:grid-cols-2"}`}
      style={{ "--tooth": toothHeight(highest) } as CSSProperties}
    >
      {row.map((product, i) => (
        <Stand key={product.project.id} product={product} alone={alone} right={right} second={i === 1} />
      ))}
    </Drawing>
  );
}

interface StandProps {
  product: Product;
  /** It has its wall for itself. */
  alone: boolean;
  /** Its wall comes from the right edge of the page. */
  right: boolean;
  /** It is the second one on a wall, on the right. */
  second: boolean;
}

function Stand({ product, alone, right, second }: StandProps) {
  const foot = useRef<HTMLDivElement>(null);
  const { project, phone, screens } = product;
  const { id, title, say } = project;
  const number = NUMBER.get(product)!;
  const heading = `product-${id}`;

  const words = (
    <div className={`${phone || alone ? "lg:self-end lg:pb-[calc(44*var(--u))]" : "lg:pb-[calc(40*var(--u))] lg:pr-8"}`}>
      <h3 id={heading} className="text-[34px] font-bold leading-[1.14] lg:text-[max(34px,calc(46*var(--u)))]">
        <Link to="/code/$id" params={{ id }} className="opens near ring-focus relative">
          {title}
        </Link>
      </h3>
      <p className="mt-2 max-w-[19em] text-[18px] leading-[1.4] [text-wrap:balance] lg:mt-3 lg:text-[20px]">{say}</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 lg:mt-5 lg:gap-x-7">
        {linksOf(project).map(({ label, href }) => (
          <a key={label} href={href} className="link reach ring-focus" aria-label={`${title}: ${label}`}>
            {label}
          </a>
        ))}
      </div>
    </div>
  );
  // The title is the link for the keyboard. A pointer may take the picture as well.
  const devices = (
    <Link
      to="/code/$id"
      params={{ id }}
      tabIndex={-1}
      aria-hidden="true"
      className={`relative mt-10 flex items-end justify-center gap-[calc(34*var(--p))] lg:mt-auto lg:gap-[calc(44*var(--u))] ${deviceRoom(product, alone)}`}
    >
      {screens.map((name, i) => (
        <Shown
          key={name}
          name={name}
          phone={phone}
          label=""
          seed={130 + 10 * number + 3 * i}
          className={`relative ${sizeOf(product, alone)}`}
        >
          {i === screens.length - 1 && (
            <Perch
              className={`left-[97%] max-[359px]:hidden max-sm:left-[99%] xl:left-[88%] ${phone ? "top-[-1.9%]" : "top-[-3.5%]"} ${second ? "lg:max-xl:hidden" : ""}`}
            />
          )}
        </Shown>
      ))}
    </Link>
  );

  return (
    <article aria-labelledby={heading} className={gridOf(product, alone, right)}>
      {words}
      {devices}
      <div ref={foot} className="relative pb-[78px] pt-5 lg:col-span-full lg:pb-[94px] lg:pt-[33px]">
        <Attach
          to={foot}
          pieces={[
            {
              part: "ruin",
              options: (place) => wallOf(place, { alone, right, second, number }),
              seed: 200 + number,
              lasts: 1.6,
              scroll: [1, 0.68],
            },
          ]}
        />
        <WeekBand
          project={id}
          name={title}
          high={HIGH}
          className={`h-[max(20px,calc(var(--tooth)*0.62px+5px))] sm:h-[max(24px,calc(var(--tooth)*0.96px+5px))] lg:h-[max(24px,calc(var(--tooth)*0.9px+6px))] ${bandRoom(alone, right, second, number)}`}
          seed={60 + number}
          lasts={1.4}
          scroll={[0.94, 0.62]}
          way={() => `/code/${id}`}
          does={`open ${title}`}
        />
        {/* On the grass in front of the wall */}
        <Perch className={`bottom-[22px] lg:bottom-[30px] ${number % 2 ? "left-[24%]" : "right-[24%]"}`} kind="low" />
      </div>
    </article>
  );
}

/** Where the words and the devices of a product stand on a wide screen. */
function gridOf({ phone }: Product, alone: boolean, right: boolean): string {
  if (alone) {
    return right
      ? "lg:grid lg:grid-cols-[minmax(0,1fr)_calc(640*var(--u))] lg:gap-x-[calc(40*var(--u))]"
      : "lg:grid lg:grid-cols-[calc(640*var(--u))_minmax(0,1fr)] lg:gap-x-[calc(56*var(--u))] lg:[&>a]:order-first";
  }
  return phone
    ? "max-lg:mt-14 max-lg:first:mt-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:content-end lg:gap-x-[calc(44*var(--u))] lg:[&>a]:order-first"
    : "max-lg:mt-14 max-lg:first:mt-0 lg:flex lg:flex-col";
}

const sizeOf = ({ phone, screens }: Product, alone: boolean) => {
  if (!phone) return alone ? "w-[calc(298*var(--p))] lg:w-[calc(500*var(--u))]" : "w-[calc(298*var(--p))] lg:w-[calc(400*var(--u))]";
  return screens.length > 1 ? "w-[calc(136*var(--p))] lg:w-[calc(178*var(--u))]" : "w-[calc(154*var(--p))] lg:w-[calc(154*var(--u))]";
};

/** Room below the screens for what the pencil draws under them, so that they stand on the wall. */
const deviceRoom = ({ phone, screens }: Product, alone: boolean) => {
  if (phone) {
    return screens.length > 1
      ? "pb-[calc(6*var(--p))] lg:justify-start lg:pb-[calc(7.5*var(--u))] lg:pl-[calc(70*var(--u))]"
      : "pb-[calc(6.5*var(--p))] lg:pb-[calc(6.5*var(--u))] lg:pl-[calc(26*var(--u))]";
  }
  return alone
    ? "pb-[calc(16.5*var(--p))] lg:pb-[calc(27.5*var(--u))]"
    : "pb-[calc(16.5*var(--p))] lg:justify-start lg:pb-[calc(22*var(--u))] lg:pl-[calc(54*var(--u))]";
};

/** The weeks end before the wall does. On a phone the walls come from the left and the right in turn. */
const bandRoom = (alone: boolean, right: boolean, second: boolean, number: number) => {
  const small = number % 2 ? "max-lg:ml-9" : "max-lg:mr-9";
  if (alone) return `${small} ${right ? "lg:ml-[calc(76*var(--u))]" : "lg:mr-[calc(76*var(--u))]"}`;
  return `${small} ${second ? "lg:ml-[calc(28*var(--u))]" : "lg:mr-[calc(28*var(--u))]"}`;
};

/** The wall under a product, or under both of a row where there is room for that. */
function wallOf(
  { element, room, boxOf }: Place,
  { alone, right, second, number }: { alone: boolean; right: boolean; second: boolean; number: number },
): RuinPlan | null {
  const wide = room >= 900;
  if (wide && second) return null;
  const page = element.closest(".drawing")!;
  const [left, , end] = boxOf(page);
  const course = wide ? 11 : 10;
  // The flat stones under the teeth belong to the weeks
  const under = wide ? 8 : 5;
  const bands = [...(wide ? page : element).querySelectorAll("[data-band]")].map((band) => {
    const [x0, y0, x1, y1] = boxOf(band);
    return [x0, y0, x1, y1 + under] as const;
  });
  const whole = wide && !alone;
  const way = whole || (wide ? !right : number % 2 === 0) ? 1 : -1;
  const [short, gone] = wide ? [148, 34] : [44, 6];
  return {
    paper: [left, end],
    from: whole || way > 0 ? left - 60 : left + gone,
    to: whole || way < 0 ? end + 60 : end - gone,
    fallen: whole ? [0, 0] : way > 0 ? [0, short] : [short, 0],
    course,
    ground: bands[0][3] + 5 * course,
    bands,
    way,
  };
}
