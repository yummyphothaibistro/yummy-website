"use strict";
function filter(c,b){document.querySelectorAll('.dish[data-cuisine]').forEach(d=>d.hidden=c!=='All'&&d.dataset.cuisine!==c);document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('active',x===b))}
document.querySelectorAll('.filters button[data-filter]').forEach(button => {
  button.addEventListener('click', () => filter(button.dataset.filter, button));
});
const reviewList=document.getElementById('reviewlist');if(reviewList){const showReviews=()=>{if(reviewList.children.length){document.getElementById('reviews').hidden=false;}};new MutationObserver(showReviews).observe(reviewList,{childList:true});showReviews();}
