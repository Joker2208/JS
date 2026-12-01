
// //////////////////////////LOOPS////////////////////////////////////


// for (let i = 0; i <= 100; i++) {
//   console.log("end");
// }

// // // // let str = "Dipesh";
// // // // for (let i of str) {
// // // //   console.log(i);
// // // // }

// // // for (let i = 1; i <= 100; i++) {
// // //   if (i % 2 === 0) {
// // //     console.log(i, "Even");
// // //   } else {
// // //     console.log(i, "Odd");
// // //   }
// // // }

// // let i = 1;
// // while (i <= 100) {
// //   if (i % 2 === 0) {
// //     console.log(i, "Even");
// //   } else {
// //     console.log(i, "Odd");
// //   }
// // }

// let num = 36;
// let guess = prompt("Guess a num: ");

// while (guess != num) {
//   guess = prompt("Try again");
// }
// console.log("Got it");


// //////////////////////STATEMENTS///////////////////////////////////////////

// let number = prompt("Enter a number:");
// // if (number % 5 === 0) {
// //   console.log("Yes");
// // } else {
// //   console.log("No");
// // }

// let score = prompt("Enter your score:");
// let grade;
// if (score >= 90 && score <= 100) {
//   grade = "A";
// } else if (score >= 70 && score <= 89) {
//   grade = "B";
// } else if (score >= 60 && score <= 69) {
//   grade = "C";
// } else if (score >= 50 && score <= 59) {
//   grade = "D";
// } else if (score >= 0 && score <= 49) {
//   grade = "F";
// } else {
//   console.log("Try again");
// }

// console.log(grade);


// ////////////////////////////////////ARRAYS////////////////////////////////////

// let heroes = ["Hulk","Ironman","Black Widow","Captain America"]

// for (let i = 0; i<heroes.length; i++){
//     console.log(i,heroes[i])
// }

// for (let hero of heroes){
//     console.log(hero.toUpperCase())
// }


// let marks = [85,45,97,54,78];
// let sum = 0;
// let avg

// for (let mark of marks){
//     sum += mark;
// }
// avg = sum / marks.length;
// console.log(avg)

// let prices = [450,740,542,650,550]

// for (let i = 0; i < prices.length; i++){
//     const discount = prices[i] * (10 / 100);
//     prices[i] = prices[i] - discount;
// }

// console.log(prices)


// let arr = ["Bloomberg","Microsoft","Google","Oracle","IBM"]

// arr.shift()
// console.log(arr)

// arr.splice(2,1,"Ola")
// console.log(arr)

// arr.push("Amazon")
// console.log(arr)


// ///////////////////////////////FUNCTIONS/////////////////////////////

// let sum = (a,b) => {
//     return a+b;
// }

// function alpha(str){
//     let count = 0;
//     for (const char of str) {
//         if (char === "a" || char === "e" || char === "i" || char === "o" || char === "u" || char === "A" || char === "E" || char === "I" || char === "O" || char === "U") {
//             count ++;  
//         }
//     }
//     console.log(count)
// }

// alpha("Hello i am under the water")

// const alpha = (str) => {
//     let count = 0;
//     for (const char of str) {
//         if (char === "a" || char === "e" || char === "i" || char === "o" || char === "u" || char === "A" || char === "E" || char === "I" || char === "O" || char === "U") {
//            count ++;  
//           }
//       }
//       console.log(count)
// }

// alpha("Hello i am under the water")


// ///////////////////////FOR EACH///////////////////////////////////////////

// let arr = [4,5,7,1,9,5];

// arr.forEach((val) => {
//     console.log(val * val);
// });

// ///////////////////////FOR EACH CALLBACK/////////////////////////////

// let arr = [4,5,7,1,9,5];

// let calcSquare = (val)  => {
//     console.log(val * val);
// }

// arr.forEach(calcSquare); //callback u have to call the function variable thats it 



// ////////////////////FILTER///////////////////////////////

// let marks = [89,78,90,95,91,65]

// let final = marks.filter((val) => {
//     return val > 90;
// } )

// console.log(final)

// //////////////////////////////////////////////////////////////////////

// let num = prompt("Enter a number: ")
// let arr = [];

// for(i=1; i<=num; i++){
//     arr.push(i); //what this does is store the value of i in the empty array we made 
// }
// console.log(arr);

// let sum = arr.reduce((total, num) => total + num, 0)
// console.log(sum)

// let mul = arr.reduce((total,mul) =>  {
//     return total * mul;
// },1);

// console.log(mul)





// /////////FUNCTIONS AND MAP FILTER REDUCE PRACTICE QUESTION////////////

// function double(num) {
//     return num *2;
// }
// let total = double(4)
// console.log(total)

///////////////////////////////////////////////////////////

// function isEven(num) {    
// return num % 2=== 0
// }
// let total = isEven(5)
// console.log(total)

/////////////////////////////////////////////////////

// function greet(name) {
//     return `Hello, ${name}!`
// }

// let final = greet("Rahul")
// console.log(final)
// //////////////////////////////////////////////////

// let double = (num) => {
//     return num *2;
// }

// let final = double(4)
// console.log(final)

// //////////////////////////////////////////////

// let isEven = (num) => {
//     return num % 2 ===0;
// }

// let total =  isEven(5)
// console.log(total)

// //////////////////////////////////////////////////////

// let add = (a,b) => a+b
// let sum = add(4,5)
// console.log(sum)

// /////////////////////////////////////////////////////

// let nums = [10,20,30,40];
// let add = nums.map((val) => {
//     let sum = val + 5 
//     return sum
// });
// console.log(add)

// ////////////////////////////////////////////////

// let square = nums.map((val) => {
//     let double = val * val
//     return double
// });

// console.log(square)

// //////////////////////////////////////////////////////

// let alpha = ["a", "b", "c"];
// let upper = alpha.map((val) => {
//     let letter = val.toUpperCase();
//     return letter
// });
// console.log(upper)

///////////////////////////////////////////////////////

// let arr = [5, 12, 8, 3, 20, 1];
// let sort = arr.filter((val) => {
//     let num = val>6;
//     return num
// });

// console.log(sort)

////////////////////////////////////////////////////////

// let arr = [1, 2, 3, 4, 5, 6];
// let odd = arr.filter((val) => {
//     let sort = val % 2 !== 0;
//     return sort 
// });
// console.log(odd)

/////////////////////////////////////////////////////

// let fruits = ["apple", "kiwi", "banana", "fig"];
// let words = fruits.filter((val) => val.length > 4);
// console.log(words)

//////////////////////////////////////////////

// let nums = [10, 20, 30, 40];
// let add = nums.reduce((val,curr) => curr+val );
// console.log(add)

/////////////////////////////////////////////////

// let nums = [5, 9, 2, 7];
// let max = nums.reduce((val,curr) =>  val>curr ? val : curr );
// console.log(max)

///////////////////////////////////////////////////////

// let nums = [3, 1, 3, 2, 3,3,3];
// let count = nums.reduce((val,curr) => curr === 3 ? val+1 : curr);
// console.log(count)

///////////////////////////////////////////////////

// let arr = [1, 2, 3, 4, 5, 6];
// let double = arr.map((val) => val*2);
// console.log(double);
// let big = double.filter((val) => val > 6 );
// console.log(big);

/////////////////////////////////////////////////////////////////

// let prices = [450, 740, 542, 650, 550];
// let discount = prices.map((val) => {
//     let offer = val * (10 / 100);
//     let final = val - offer;
//     return final;
// });
// console.log(discount);

// let sum = discount.reduce((val,curr) => val+curr, 0);
// console.log(sum)

//////////////////////////////////////////////////////////////

// let arr =[1, 2, 3, 4, 5];
// let even  = arr.filter((val) => val%2 === 0);
// console.log(even)
// let mul = even.reduce((val,curr) => val*curr,1);
// console.log(mul)

///////////////////////SETS////////////////////////////////////

// const emails = new Set(["a@x.com", "b@x.com", "a@x.com", "c@x.com", "b@x.com"]);
// const arr = [...emails];
// console.log(arr)

///////////////////////////////////////////////////

// const rahulFriend = new Set(["Priya", "Amit", "Neha"]);
// const priyaFriend = new Set(["Neha", "Zoya", "Amit"]);
// const share = rahulFriend.intersection(priyaFriend);
// const result = [...share]
// console.log(result)

//////////////////////////////////////////////////////////

// function firstRepeat (arr) {
// const count = new Set();
//     for(const n of arr){
//         if (count.has(n)){
//             return n;
//         }    
//         else {
//             count.add(n);
//         }
//     }
// }

// console.log(firstRepeat([3, 5, 2, 5, 3]))

///////////////////////////////////////////////////

// function hasDuplicates(arr) {
//     const seen  = new Set();
//     for (const n of arr){
//         if (seen.has(n)){
//             return true;
//         }
//         else {
//             seen.add(n);
//         }
//     }
//             return false;

// }
// console.log(hasDuplicates([1, 2, 3]));

///////////////////////////////////////////////////////

// function onlyInFirst(a, b) {
//     const seta = new Set(a);
//     const setb = new Set(b);
//     const value = seta.difference(setb);
//     return [...value]
// }
// console.log(onlyInFirst([1, 2, 3, 4], [3, 4, 5]));

////////////////////////////////////////////////////

// function uniqueLetters(word) {
//     const letters = new Set(word);
//     return [...letters];
// }
// console.log(uniqueLetters("banana"));


/////////////////////////////MAPS////////////////////////////////////////

// const sentence = "the cat and the dog and the bird" //this is a string
// const words = sentence.split(" ")  //this is to split the string in seperate words
// const counts = new Map() //creates an empty map

// // Part 1: count every word
// words.forEach((word) => {
//   const count = counts.get(word)

//   if (count) {
//     counts.set(word, count + 1)
//   } else {
//     counts.set(word, 1)
//   }
// })

// // Part 2: find the word with the highest count
// let topWord = ""
// let topCount = 0

// for (const [word, count] of counts) {
//   if (count > topCount) {
//     topWord = word
//     topCount = count
//   }
// }

// console.log(counts)
// console.log(topWord)

