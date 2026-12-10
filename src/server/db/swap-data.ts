/**
 * Built-in swaps: [ingredient, what can stand in, how it changes the drink].
 * Seeded once by name; pairs whose ingredients aren't in the bar list are skipped.
 */
export const STARTER_SWAPS: [string, string, string][] = [
  ["Blanco Tequila", "Vodka", "Cleaner and lighter, without the agave bite."],
  ["Vodka", "Blanco Tequila", "Earthier, with an agave bite."],
  ["Vodka", "Gin", "Adds juniper and botanicals."],
  ["Gin", "Vodka", "Cleaner, without the botanicals."],
  ["Citrus Vodka", "Vodka", "Less citrus: add a lemon twist."],
  ["Vodka", "Citrus Vodka", "Adds a lemony note."],
  ["Bourbon", "Rye Whiskey", "Spicier and drier."],
  ["Rye Whiskey", "Bourbon", "Rounder and sweeter."],
  ["White Rum", "Aged Rum", "Richer, with vanilla and oak."],
  ["Aged Rum", "White Rum", "Lighter and brighter."],
  ["Lime Juice", "Lemon Juice", "Softer and a little sweeter."],
  ["Lemon Juice", "Lime Juice", "Sharper and more tropical."],
  ["Simple Syrup", "Agave Syrup", "Richer; use a touch less."],
  ["Agave Syrup", "Simple Syrup", "Cleaner sweetness; use a touch more."],
  ["Simple Syrup", "Rich Simple Syrup", "Use about two-thirds as much."],
  ["Rich Simple Syrup", "Simple Syrup", "Use about half as much again."],
  ["Simple Syrup", "Demerara Syrup", "Toffee notes; use about two-thirds as much."],
  ["Demerara Syrup", "Rich Simple Syrup", "Cleaner, without the toffee notes."],
  ["Demerara Syrup", "Simple Syrup", "Lighter; use about half as much again."],
  ["Cointreau", "Triple Sec", "Sweeter and softer."],
  ["Triple Sec", "Cointreau", "Drier and stronger."],
  ["Cointreau", "Orange Curaçao", "Richer, with a brandy note."],
  ["Triple Sec", "Orange Curaçao", "Richer, with a brandy note."],
  ["Orange Curaçao", "Cointreau", "Brighter and drier."],
  ["Orange Curaçao", "Triple Sec", "Lighter and sweeter."],
  ["Champagne", "Prosecco", "Fruitier and softer."],
  ["Prosecco", "Champagne", "Drier and toastier."],
  ["Soda Water", "Grapefruit Soda", "Sweeter, with grapefruit."],
];
