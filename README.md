# Class Manager

A small web app for teachers of weekend classes. It replaces the paper register.

Built with HTML, CSS and plain JavaScript. No frameworks and no build step.

## What it does

- Add and remove students, with a parent name and phone number
- Mark each student present, late or absent for a class day
- Track homework and write down the lesson for each day
- Show how many classes each student has come to
- Search the class by student name

## Run it

Open `index.html` in a browser.

## How it works

- `index.html` holds the page and a `<template>` for one student row.
- `style.css` holds the design, including the phone layout.
- `script.js` keeps the class in one object, saves it to `localStorage`, and redraws the list.

The students in the sample class are made up. Data stays in the browser it was entered in, so it
does not sync between devices, and clearing the browser's site data deletes it.
