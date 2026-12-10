/**
 * Built-in swaps: [ingredient, what can stand in, how it changes the drink].
 * Seeded once by name; pairs whose ingredients aren't in the bar list are skipped.
 */
export const STARTER_SWAPS: [string, string, string][] = [
  ["Blanco tequila", "Vodka", "Cleaner and lighter, without the agave bite."],
  ["Vodka", "Blanco tequila", "Earthier, with an agave bite."],
  ["Vodka", "Gin", "Adds juniper and botanicals."],
  ["Gin", "Vodka", "Cleaner, without the botanicals."],
  ["Citrus vodka", "Vodka", "Less citrus: add a lemon twist."],
  ["Vodka", "Citrus vodka", "Adds a lemony note."],
  ["Bourbon", "Rye whiskey", "Spicier and drier."],
  ["Rye whiskey", "Bourbon", "Rounder and sweeter."],
  ["White rum", "Aged rum", "Richer, with vanilla and oak."],
  ["Aged rum", "White rum", "Lighter and brighter."],
  ["Lime juice", "Lemon juice", "Softer and a little sweeter."],
  ["Lemon juice", "Lime juice", "Sharper and more tropical."],
  ["Simple syrup", "Agave syrup", "Richer; use a touch less."],
  ["Agave syrup", "Simple syrup", "Cleaner sweetness; use a touch more."],
  ["Simple syrup", "Rich simple syrup", "Use about two-thirds as much."],
  ["Rich simple syrup", "Simple syrup", "Use about half as much again."],
  ["Simple syrup", "Demerara syrup", "Toffee notes; use about two-thirds as much."],
  ["Demerara syrup", "Rich simple syrup", "Cleaner, without the toffee notes."],
  ["Demerara syrup", "Simple syrup", "Lighter; use about half as much again."],
  ["Cointreau", "Triple sec", "Sweeter and softer."],
  ["Triple sec", "Cointreau", "Drier and stronger."],
  ["Cointreau", "Orange curaçao", "Richer, with a brandy note."],
  ["Triple sec", "Orange curaçao", "Richer, with a brandy note."],
  ["Orange curaçao", "Cointreau", "Brighter and drier."],
  ["Orange curaçao", "Triple sec", "Lighter and sweeter."],
  ["Champagne", "Prosecco", "Fruitier and softer."],
  ["Prosecco", "Champagne", "Drier and toastier."],
  ["Soda water", "Grapefruit soda", "Sweeter, with grapefruit."],
];
