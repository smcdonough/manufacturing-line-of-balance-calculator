# manufacturing-line-of-balance-calculator

A single-page web app that calculates a manufacturing line of balance (LOB).
Open `index.html` in a browser; it has no build step and no dependencies
beyond Google Fonts.

- **Results grid:** the assembly (bill of materials) runs down the left, time
  periods across to the right. Each cell is the cumulative (or per-period)
  quantity that must be finished to meet the contract item's schedule lines,
  offset by cumulative lead time.
- **Supply coverage colors:** each period's requirement is filled from stock,
  then purchase and production orders in promise-date order:
  blue = stock, green = order promised in time, yellow = order promised late,
  purple = order with no promise date, red = no supply.
- **Progress chart:** actual (from material documents) versus the line of
  balance at a chosen review period.

Tables and fields use SAP (ECC / S/4HANA) names: VBAK, VBAP, VBEP,
MARA/MAKT/MARC/MARD, MAST/STPO, EKPO/EKES, AFKO/AFPO and MSEG/MATDOC.
See the SAP field reference at the bottom of the page.

Data is sample data, edited in the page and saved only in your browser
(localStorage). It is not connected to an SAP system.
