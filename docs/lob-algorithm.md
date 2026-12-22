# Line of balance algorithm

Last updated Dec 22, 2026. This file describes the algorithm in `index.html`; update it in the same commit whenever the calculation changes, and rebuild `docs/lob-algorithm.pdf` with `node tools/build-pdf.js`.

## Overview

The calculator turns customer delivery dates into the cumulative quantity of every part that must be finished by each date, then checks that requirement against stock, open orders and actual progress. It runs entirely in the browser, recalculating on every edit.

The main output is a grid for the selected contract (or for sales orders with no contract):

- **Rows:** one block per contract line. Each block starts with the line’s cumulative deliveries, then lists every part in the end item’s bill of materials, indented by level.
- **Columns:** time buckets (days, ISO weeks or months) from a horizon start date.
- **Cells:** the cumulative quantity of that part needed by the end of that bucket (or the quantity needed within it, in per-bucket view), colored by how it is supplied. Clicking a cell opens a pop-up listing the deliveries behind its quantity (step 4's requirement events) and the stock and orders covering each one.

A second output, **Progress against the line**, compares actual completions with the requirement at a status date. It gives the classic line-of-balance verdict for each part: on or ahead of the line, or behind it and by how much.

## Inputs

The algorithm reads these tables. Master data changes rarely; the rest is the demand, supply and progress being planned.

| Table | Fields the algorithm uses | Used in step |
| --- | --- | --- |
| Contract lines | Contract, line number, end-item part, order qty | 1 Demand |
| Delivery schedule | Contract line, delivery date, quantity | 1 Demand |
| Sales orders | Part, quantity, delivery date, optional contract line | 1 Demand |
| Item master | Part, Make/Buy, lead time, on-hand (free) stock | 2 Explosion, 4 Allocation |
| Bill of materials | Parent part, component part, qty per | 2 Explosion |
| Shop calendar | Working weekdays, holidays, whether purchasing lead time counts working days | 2 Explosion |
| Contract stock | Contract line, part, reserved qty | 4 Allocation |
| Purchase and work orders | Part, quantity, due date, promise date, optional pegged contract line | 4 Allocation |
| Inventory transactions | Part, date, type, quantity | 6 Progress |
| Customer master, Vendor master, Work center master, Routing, Contracts | Names, links and work center capacity | Not used in the line of balance; work centers and routings feed the work center load (step 7) |

Page settings complete the inputs: horizon start, bucket size (day, week or month), number of buckets (1 to 120), status date, and cumulative or per-bucket view.

## Step 1: Build the demand

Demand is a list of **demand units**, each an end item with a set of dated deliveries. There are two kinds:

1. **Contract line.** Its deliveries are its rows in the delivery schedule plus every sales order line linked to it. The two are added, not netted.
2. **Standalone sales order line.** A sales order line with no contract line is a unit of its own, with one delivery. These appear together under “Sales orders (no contract)” in the contract picker.

Deliveries with no valid date are ignored. A delivery dated before the horizon start counts in the first bucket.

The grid and chart show only the units of the selected contract (and line, if one is picked). Allocation in step 4 always uses every unit, because all contracts and sales orders compete for the same supply.

## Step 2: Explode the bill of materials and offset by lead time

For each demand unit, the end item’s bill of materials is walked depth first. Every part reached becomes one row, carrying three values:

- **Depth:** its level below the end item (0 for the end item).
- **Qty per end item (q):** the product of the qty-per values on the path from the end item down to it.
- **Steps:** the lead time of every part on that path, the end item’s own included, in order from delivery downward.

A part used in two places in the same bill of materials gets two rows, one per path. A component that would repeat a part already on its own path is skipped, so a loop in the data cannot recurse forever.

Lead time means how long before its parent’s need date a part must be complete. Each step counts on the shop calendar:

- **Make parts:** manufacturing lead time in working days. A working day is a ticked weekday that is not a holiday.
- **Buy parts:** purchasing lead time in calendar days, unless the calendar is set to count it in working days too.

The **need date** of a part for one delivery is the delivery date stepped back by each lead time in turn:

```math
need_k = need_{k-1} - LT_k \quad (need_0 = \text{delivery date})
```

The working-day steps skip non-working days, so a holiday on the path pushes the need date earlier. The grid’s Offset column shows the total as working days plus calendar days (for example 15 wd + 21 d).

## Step 3: Compute the line of balance

The cumulative requirement for a part row by the end of bucket b is its qty per end item times the deliveries whose need date falls on or before the bucket’s last day:

```math
R(part, b) = q \cdot \sum_{d \,:\, need(d) \le end(b)} qty(d)
```

Read across a row, these values are the line of balance for that part: a rising staircase that leads the delivery staircase by the part’s offset. Per-bucket view shows the difference between neighbouring buckets instead. The deliveries row at the top of each block is the same sum with no offset and q = 1.

Buckets are days, weeks starting Monday (labelled by ISO week), or calendar months, counted from the horizon start. In day view, weekends and holidays are shaded; in week view the header shows each week’s working days.

## Step 4: Allocate supply to each requirement

Every delivery of every demand unit creates one requirement event per part row: q × delivery qty, needed on that row’s need date. Events are gathered per part across all demand units, then filled one at a time in need-date order; a tie goes to the contract line listed first.

Each event takes supply from up to four pools, in this order, until it is filled. Which pools a contract line may use depends on the **supply rule** chosen at the top of the page:

| Pool | Strict make-to-order (default) | Shared after own |
| --- | --- | --- |
| 1. Stock reserved for its own contract line (contract stock) | Yes | Yes |
| 2. Free on-hand stock (item master On hand) | No | Yes |
| 3. Orders pegged to its own contract line, in due-date order | Yes | Yes |
| 4. Unpegged orders, in due-date order | No | Yes |

Under strict make-to-order each contract line is its own planning segment: free stock and unpegged orders never reach it, and the planner must reserve stock or peg an order to cover it. Sales orders with no contract line have no segment, so under either rule they use pools 2 and 4 only.

Whatever is left after the allowed pools is uncovered. Rules that apply throughout:

- Orders pegged to, and stock reserved for, another contract line are never used.
- Due-date order sorts by due date, falling back to the promise date, with orders that have neither last.
- Pools are consumed for good: a quantity taken by an earlier event is gone for later ones.
- Events whose need date falls after the horizon still consume supply, though they have no cell to show.

The result for each event is the list of what it took (“10 from stock reserved for line 2, 5 from PO-60011 …”) and a status, used in step 5.

## Step 5: Color the cells

Each portion an event takes gets a status; the event’s status is the worst of its portions, and a cell’s color is the worst status among the events whose need date falls in that bucket.

| Status | Color | Rule | Action it suggests |
| --- | --- | --- | --- |
| 0 | Blue | Taken from reserved or free stock | None |
| 1 | Green | Taken from an order whose promise date is on or before the need date | None |
| 2 | Yellow | Taken from an order whose promise date is after the need date | Expedite |
| 3 | Purple | Taken from an order with no promise date | Confirm a date |
| 4 | Red | Part of the requirement is not covered by any pool | Place an order |

The due date only sets the order in which orders are consumed; the color always compares the promise date with the need date. A cell with no requirement event stays uncolored, and hovering any cell lists what each of its events took.

## Step 6: Measure progress against the line

At the status date, each part’s actual is compared with its required quantity. This is the classic line-of-balance check.

1. **Actual** = the sum of the part’s inventory transactions dated on or before the status date. PO receipts, WO completions and shipments add; scrap subtracts; a negative quantity reverses a transaction. Transactions belong to a part, not a contract, so a part used on two contracts shares one actual.
2. **Required** = the part’s cumulative requirement at the status date (step 3), summed over every row and contract line where it appears in the selected view.
3. **Gap** = actual − required. A part is behind the line when the gap is negative.
4. **End-item equivalents:** both values are divided by the part’s average qty per end item, so parts used 1, 2 or 4 per unit share one scale. Each chart bar shows actual, with a marker at the required quantity.
5. **Headline:** the number of parts behind, and the worst one, ranked by its shortfall in end-item equivalents. For example: “On Feb 5, 2027, 6 of 10 parts on C-1042 are behind the line. Worst: Electric motor, 33 short.”

## Step 7: Load the work centers

After allocation, every make-part requirement that is not covered by stock must be built. The quantity to build comes in pieces: quantity taken from a work order, and quantity with no supply.

- **Part with a routing:** each operation loads its own work center with setup hours plus run hours times the quantity. Setup is charged once per work order, shared in proportion to the quantity each requirement takes from it, and once in full for an uncovered quantity.
- **Part without a routing:** the item master's Run hrs/unit times the quantity loads the work order's work center, or else the part's primary work center (or "No work center").
- **Timing:** the hours are spread over the working days of the part's lead time, ending the day before the need date (on the need date itself if the lead time is zero). With a routing the operations follow each other in operation-number order: each takes a share of those days in proportion to its hours. Each bucket gets the share that falls in it; days outside the horizon are dropped.
- Capacity in a bucket is the work center's hours per day times the shop-calendar working days in it.
- Cells are colored under 85%, 85–100% and over 100% of capacity. Clicking a cell lists the requirements and operations behind its hours.

Load covers all contract lines and sales orders, whatever line is selected. It is a report only: the line of balance still assumes unlimited capacity and does not move work to fit. Routing operations do not change lead times; the part's lead time in the item master still sets the offset.

## Worked example: the electric motor on C-1042 line 1

The sample’s weekly grid starts Monday, Jan 4, 2027. Line 1 delivers hydraulic pumps (PMP-1000) on Fridays, starting with 5 on Jan 22. Each pump needs one final assembly (PMP-1100), and each assembly needs one electric motor (MTR-4000).

**Offset.** The path from delivery to the motor has three lead times: pump 0 wd, final assembly 5 wd, motor 21 d (a buy part, so calendar days).

1. Jan 22 minus 0 working days = Jan 22.
2. Jan 22 minus 5 working days = Jan 14. Jan 18 is a holiday (Martin Luther King Jr. Day), so the count skips it.
3. Jan 14 minus 21 calendar days = **Dec 24, 2026**, the motor’s need date for the first delivery.

**Requirement.** Dec 24 is before the horizon, so it counts in week 1. The deliveries of Jan 29 (10) and Feb 5 (15) offset to Jan 1 and Jan 8, also in week 1, so the motor row starts at 5 + 10 + 15 = **30**. It then climbs to 165 with the schedule, and to 175 in week 9: SO-7001 adds 10 pumps on Apr 2, after the horizon ends, but its motors are needed inside it.

**Allocation.** Under the default strict make-to-order rule, the motor's supply for line 1 is its two purchase orders pegged to the line, used in due-date order: PO-60018 (80, promised Jan 22), then PO-60019 (85, promised Feb 12). The Dec 24 event takes 5 from PO-60018, promised after the need date, so week 1 is **yellow** (expedite). Weeks 6 to 8 are green, where PO-60019’s Feb 12 promise is in time. Week 9 is **red**: the two orders total 165, but line 1 alone needs 175.

**Progress.** At the Feb 5 status date the motor’s actual is well under its requirement, and it is the worst part on the contract: 33 short.

## Assumptions, edge cases and differences from classic LOB

**Assumptions**

- Lead times are fixed per part; there is no queue, batching or capacity limit.
- Qty per is per one parent (a BOM base quantity of 1), with no scrap or yield factor.
- Requirements are gross: free stock and orders are netted in allocation (step 4), not subtracted from the line itself.
- Actuals come only from inventory transactions; work in progress is not counted.

**Edge cases**

- A loop in the bill of materials is cut where a part would repeat on its own path.
- A shop calendar with no working weekdays treats every day as a working day.
- A delivery or order with no valid date is left out; an order with no due date sorts by promise date, and one with neither sorts last.
- Deleting a contract line unpegs its orders, drops its reserved stock, and turns its linked sales order lines into standalone demand.

**Differences from classic LOB**

- Classic line of balance has four elements: the objective chart (cumulative planned and actual deliveries), the program chart (control points set back from delivery by lead time), the progress chart (actual per control point at the status date) and the line of balance across it. The Classic line of balance section draws all four for one contract line; the line itself comes from step 3, and the progress bars from step 6, in end-item units.
- The cell colors are an ERP supply-coverage view, not part of classic LOB: they show how each requirement is supplied, not whether production is ahead.
- Strict make-to-order planning keeps a contract line to its own stock and orders; that is the default supply rule. The shared-after-own rule lets a contract line also draw on free stock and unpegged orders, as planners often do in practice by transferring stock.
