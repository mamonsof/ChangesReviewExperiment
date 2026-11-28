// The Continue button works only after the participant has given consent
const consent = document.getElementById("consent");
const continueButton = document.getElementById("continue");

// every time the checkbox is ticked or unticked, enable or disable the button
consent.addEventListener("change", function () {
    continueButton.disabled = !consent.checked;
});

continueButton.addEventListener("click", function () {
    sessionStorage.setItem("consent", "yes");
    window.location.href = "user.html";
});
