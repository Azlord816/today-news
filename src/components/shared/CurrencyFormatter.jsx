import React from "react";

/**
 * Format a price amount with the correct currency symbol
 * @param {number} amount - The amount to format (can be in cents or whole currency)
 * @param {string} currency - The currency code (USD, VND, EUR, etc.)
 * @param {string} currencySymbol - The currency symbol ($, ₫, €, etc.)
 * @param {boolean} isCents - Whether the amount is in cents (default: false)
 * @returns {string} Formatted price string
 */
export function formatPrice(amount, currency = "USD", currencySymbol, isCents = false) {
  if (amount === null || amount === undefined) return "0";
  
  const value = isCents ? amount / 100 : amount;
  
  // Currency-specific formatting - symbol is determined by currency code, not passed symbol
  const currencyFormatters = {
    VND: () => {
      // VND uses ₫ symbol and no decimal places
      return `₫${Math.round(value).toLocaleString('vi-VN')}`;
    },
    USD: () => {
      return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    EUR: () => {
      return `€${value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    GBP: () => {
      return `£${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    JPY: () => {
      return `¥${Math.round(value).toLocaleString('ja-JP')}`;
    },
    KRW: () => {
      return `₩${Math.round(value).toLocaleString('ko-KR')}`;
    },
    CNY: () => {
      return `¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  // Use specific formatter based on currency code
  if (currencyFormatters[currency]) {
    return currencyFormatters[currency]();
  }

  // Default formatting - use passed symbol or currency code
  const symbol = currencySymbol || currency || "$";
  return `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format price from cents with currency info from an order/item
 * @param {number} cents - Amount in cents
 * @param {object} item - Object containing currency and currency_symbol
 * @returns {string} Formatted price string
 */
export function formatPriceCents(cents, item = {}) {
  return formatPrice(
    cents,
    item.currency || "USD",
    item.currency_symbol,
    true
  );
}

/**
 * React component for displaying formatted prices
 */
export default function CurrencyDisplay({ 
  amount, 
  currency = "USD", 
  currencySymbol = "$", 
  isCents = false,
  className = ""
}) {
  return (
    <span className={className}>
      {formatPrice(amount, currency, currencySymbol, isCents)}
    </span>
  );
}