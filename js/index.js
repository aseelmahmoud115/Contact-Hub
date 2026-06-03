//=============== Choose an image ===============
document
  .getElementById("changePhotoBtn")
  .addEventListener("click", function () {
    document.getElementById("photoInput").click();
  });

document
  .getElementById("photoInput")
  .addEventListener("change", function (event) {
    var file = event.target.files[0];
    if (file && file.type.startsWith("image/")) {
      var reader = new FileReader();

      reader.onload = function (e) {
        document.getElementById("avatarImage").src = e.target.result;
        document.getElementById("avatarImage").style.display = "block";
        document.getElementById("defaultAvatarIcon").style.display = "none";
      };

      reader.readAsDataURL(file);
    }
  });

//=============== Global variable ===============
var contacts = [];
var currentEditId = null;
var contactsContainer = document.getElementById("contactsContainer");
var emptyState = document.getElementById("emptyState");
var searchInput = document.getElementById("searchInput");

var contactForm = document.getElementById("contactForm");
var modalTitle = document.getElementById("contactModalLabel");
var saveContactBtn = document.getElementById("saveContactBtn");
var modal = new bootstrap.Modal(document.getElementById("contactModal"));

var fullNameInput = document.getElementById("fullName");
var phoneInput = document.getElementById("phoneNumber");
var emailInput = document.getElementById("emailAddress");
var addressInput = document.getElementById("address");
var groupSelect = document.getElementById("groupSelect");
var notesInput = document.getElementById("notes");
var isFavoriteCheckbox = document.getElementById("isFavorite");
var isEmergencyCheckbox = document.getElementById("isEmergency");
var avatarImage = document.getElementById("avatarImage");
var defaultAvatarIcon = document.getElementById("defaultAvatarIcon");
var photoInput = document.getElementById("photoInput");

var totalCountSpan = document.getElementById("total-count");
var favoritesCountSpan = document.getElementById("favorites-count");
var emergencyCountSpan = document.getElementById("emergency-count");
var contactsCountText = document.getElementById("contacts-count-text");
var favoritesSidebarList = document.getElementById("favoritesSidebarList");
var emergencySidebarList = document.getElementById("emergencySidebarList");

// Generate unique ID
function generateId() {
  return Date.now();
}

// Create a new contact
function createContactObject(avatarBase64 = "") {
  return {
    id: generateId(),
    fullName: fullNameInput.value.trim(),
    phone: phoneInput.value.trim(),
    email: emailInput.value.trim(),
    address: addressInput.value.trim(),
    group: groupSelect.value,
    notes: notesInput.value.trim(),
    isFavorite: isFavoriteCheckbox.checked,
    isEmergency: isEmergencyCheckbox.checked,
    avatar: avatarBase64,
    createdAt: new Date().toISOString(),
  };
}

// Save Data to LocalStorage
function saveToLocalStorage() {
  localStorage.setItem("contacts", JSON.stringify(contacts));
}

// Load data from LocalStorage
function loadFromLocalStorage() {
  var storedContacts = localStorage.getItem("contacts");
  if (storedContacts) {
    contacts = JSON.parse(storedContacts);
  } else {
    contacts = [];
  }

  if (localStorage.getItem("contacthub_data")) {
    localStorage.removeItem("contacthub_data");
  }

  renderAllContacts();
  updateStats();
  updateSidebars();
}

//=============== Validation Functions ===============
// ? Name verification
function validateName(name) {
  var nameRegex = /^[A-Za-z\u0600-\u06FF\s]{2,50}$/;
  return nameRegex.test(name);
}

fullNameInput.addEventListener("input", function () {
  var name = fullNameInput.value.trim();
  var isValid = validateName(name);
  showValidationError(
    fullNameInput,
    isValid,
    "Name should contain only letters and spaces (2-50 characters)",
  );
});

// ? phoneNumber verification
function validatePhone(phone) {
  var phoneRegex = /^(010|011|012|015)[0-9]{8}$/;
  return phoneRegex.test(phone);
}

phoneInput.addEventListener("input", function () {
  var phone = phoneInput.value.trim();
  var isFormatValid = validatePhone(phone);
  // var excludeId = currentEditId;

  if (!isFormatValid) {
    showValidationError(
      phoneInput,
      false,
      "Please enter a valid Egyptian phone number",
    );
    return;
  } else {
    showValidationError(phoneInput, true);
  }
});

// ? Email verification
function validateEmail(email) {
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

emailInput.addEventListener("input", function () {
  var email = emailInput.value.trim();
  if (email === "") {
    emailInput.classList.remove("is-invalid", "is-valid");
  } else {
    var isValid = validateEmail(email);
    showValidationError(
      emailInput,
      isValid,
      "Please enter a valid email address",
    );
  }
});

// ? Display verification messages
function showValidationError(inputElement, isValid, customMessage = null) {
  if (isValid) {
    inputElement.classList.remove("is-invalid");
    inputElement.classList.add("is-valid");
  } else {
    inputElement.classList.add("is-invalid");
    inputElement.classList.remove("is-valid");
    if (
      customMessage &&
      inputElement.nextElementSibling?.classList.contains("invalid-feedback")
    ) {
      inputElement.nextElementSibling.textContent = customMessage;
    }
  }
}

// ? check the fields before saving
function validateForm() {
  var name = fullNameInput.value.trim();
  var phone = phoneInput.value.trim();
  var email = emailInput.value.trim();
  var excludeId = currentEditId;

  var isValid = true;

  // Name validation
  var isNameValid = validateName(name);
  showValidationError(
    fullNameInput,
    isNameValid,
    "Name should contain only letters and spaces (2-50 characters)",
  );
  if (!isNameValid) isValid = false;

  // Phone validation
  var isPhoneValid = validatePhone(phone);
  if (!isPhoneValid) {
    showValidationError(
      phoneInput,
      false,
      "Please enter a valid Egyptian phone number",
    );
    isValid = false;
  }

  // Email validation
  var isEmailValid = validateEmail(email);
  if (email !== "" && !isEmailValid) {
    showValidationError(
      emailInput,
      false,
      "Please enter a valid email address",
    );
    isValid = false;
  } else {
    showValidationError(emailInput, true);
  }
  return isValid;
}

//=============== Render Functions ===============
function resetForm() {
  contactForm.reset();
  currentEditId = null;
  modalTitle.textContent = "Add New Contact";
  saveContactBtn.innerHTML =
    '<i class="fa-solid fa-check small"></i> Save Contact';

  avatarImage.src = "";
  avatarImage.style.display = "none";
  defaultAvatarIcon.style.display = "block";
  photoInput.value = "";

  var inputs = [fullNameInput, phoneInput, emailInput];
  inputs.forEach((input) => {
    input.classList.remove("is-valid", "is-invalid");
  });
}

document
  .getElementById("contactModal")
  .addEventListener("hidden.bs.modal", function () {
    resetForm();
  });

document
  .querySelector('[data-bs-target="#contactModal"]')
  .addEventListener("click", function () {
    resetForm();
  });

function renderAllContacts(filteredContacts = null) {
  var listToRender = filteredContacts !== null ? filteredContacts : contacts;

  if (listToRender.length === 0) {
    contactsContainer.classList.add("d-none");
    emptyState.classList.remove("d-none");
    return;
  } else {
    emptyState.classList.add("d-none");
    contactsContainer.classList.remove("d-none");
  }

  var cartona = "";
  for (var i = 0; i < listToRender.length; i++) {
    var contact = listToRender[i];

    var imgDisplay =
      contact.avatar && contact.avatar !== "" ? contact.avatar : null;
    var groupTagClass = "";
    if (contact.group) {
      var groupLower = contact.group.toLowerCase();
      if (groupLower === "family") groupTagClass = "tag-family";
      else if (groupLower === "friends") groupTagClass = "tag-friends";
      else if (groupLower === "work") groupTagClass = "tag-work";
      else if (groupLower === "school") groupTagClass = "tag-school";
      else if (groupLower === "other") groupTagClass = "tag-other";
    }

    var avatarHtml;
    if (imgDisplay) {
      avatarHtml = `<img src="${imgDisplay}" alt="${contact.fullName}" class="rounded-4 object-fit-cover avatar" id="contact-img-${contact.id}" />`;
    } else {
      avatarHtml = `<div class="rounded-4 d-flex align-items-center justify-content-center text-white fw-bold contact-avatar-initial" id="contact-avatar-${contact.id}">${contact.fullName.charAt(0).toUpperCase()}</div>`;
    }

    cartona += `
      <div class="col-md-6 col-12">
        <div class="card-contact bg-white rounded-4 overflow-hidden position-relative" id="contact-card-${contact.id}">
          <div class="p-4">
            <div class="d-flex align-items-start gap-3 mb-3">
              <div class="avatar-container position-relative">
                ${avatarHtml}
                ${contact.isFavorite ? `<i class="fa-solid fa-star text-white bg-warning d-flex justify-content-center align-items-center rounded-circle fav-tag-icon position-absolute" id="fav-tag-${contact.id}"></i>` : ""}
                ${contact.isEmergency ? `<i class="fa-solid fa-heart-pulse text-white bg-danger d-flex justify-content-center align-items-center rounded-circle emergency-tag-icon position-absolute" id="emergency-tag-${contact.id}"></i>` : ""}
              </div>
              
              <div class="profile-info d-flex flex-column gap-1 flex-grow-1">
                <h4 class="name fs-6 fw-bold mb-0 text-dark text-capitalize">${contact.fullName}</h4>
                <div class="phone-box d-flex align-items-center gap-2 mt-1" id="phone-box-${contact.id}">
                   <i class="fas fa-phone-alt small d-flex justify-content-center align-items-center rounded-3 phone-icon-card" id="phone-icon-${contact.id}"></i>
                   <span class="fw-semibold small text-muted">${contact.phone}</span>
                </div>
              </div>
            </div>

            <div class="details-section d-flex flex-column gap-2 mb-3" id="details-section-${contact.id}">
              ${
                contact.email
                  ? `
              <div class="detail-item d-flex align-items-center gap-2" id="email-detail-${contact.id}">
                <span class="d-flex justify-content-center align-items-center rounded-3 small email-icon-card" id="email-icon-${contact.id}"><i class="fas fa-envelope small"></i></span>
                <span class="text-muted small text-truncate" id="email-text-${contact.id}">${contact.email}</span>
              </div>`
                  : ""
              }

              ${
                contact.address
                  ? `
              <div class="detail-item d-flex align-items-center gap-2" id="address-detail-${contact.id}">
                <span class="d-flex justify-content-center align-items-center rounded-3 small address-icon-card" id="address-icon-${contact.id}"><i class="fas fa-map-marker-alt small"></i></span>
                <span class="text-muted small text-capitalize" id="address-text-${contact.id}">${contact.address}</span>
              </div>`
                  : ""
              }
            </div>

            <div class="tag-section d-flex align-items-center gap-2 flex-wrap" id="tag-section-${contact.id}">
              ${contact.group && contact.group !== "Select a group" ? `<span class="tag ${groupTagClass} py-1 px-2 rounded-2 small" id="group-tag-${contact.id}">${contact.group}</span>` : ""}
              ${contact.isEmergency ? `<span class="tag tag-heart py-1 px-2 rounded-2 small" id="emergency-tag-text-${contact.id}"><i class="fa-solid fa-heart-pulse small text-danger me-1"></i>Emergency</span>` : ""}
            </div>
          </div>

          <div class="px-3 py-2 d-flex align-items-center justify-content-between contact-card-footer" id="contact-footer-${contact.id}">
            <div class="left-foot d-flex align-items-center gap-2" id="left-foot-${contact.id}">
              <a href="tel:${contact.phone}" class="btn btn-phone p-2 rounded-3 d-flex justify-content-center align-items-center border-0 text-decoration-none" id="call-btn-${contact.id}">
                <i class="fas fa-phone-alt"></i>
              </a>
              ${
                contact.email
                  ? `
              <a href="mailto:${contact.email}" class="btn btn-envelope p-2 rounded-3 d-flex justify-content-center align-items-center border-0 text-decoration-none" id="email-btn-${contact.id}">
                <i class="fas fa-envelope"></i>
              </a>`
                  : ""
              }
            </div>

            <div class="right-foot d-flex align-items-center gap-2" id="right-foot-${contact.id}">
              <button onclick="toggleFavorite(${contact.id})" class="btn btn-favorite p-2 rounded-3 d-flex justify-content-center align-items-center border-0 ${contact.isFavorite ? "active" : ""}" id="fav-btn-${contact.id}">
                <i class="${contact.isFavorite ? "fa-solid" : "fa-regular"} fa-star"></i>
              </button>
              <button onclick="toggleEmergency(${contact.id})" class="btn btn-heart p-2 rounded-3 d-flex justify-content-center align-items-center border-0 ${contact.isEmergency ? "active" : ""}" id="emergency-btn-${contact.id}">
                <i class="${contact.isEmergency ? "fa-solid fa-heart-pulse" : "fa-regular fa-heart"}"></i>
              </button>
              <button onclick="editContact(${contact.id})" class="btn btn-edit p-2 rounded-3 d-flex justify-content-center align-items-center border-0" id="edit-btn-${contact.id}">
                <i class="fas fa-pen"></i>
              </button>
              <button onclick="deleteContact(${contact.id})" class="btn btn-delete p-2 rounded-3 d-flex justify-content-center align-items-center border-0" id="delete-btn-${contact.id}">
                <i class="fas fa-trash-alt"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  contactsContainer.innerHTML = cartona;
}

//=============== Stats Updates ===============
function updateStats() {
  var total = contacts.length;
  var favorites = contacts.filter((c) => c.isFavorite).length;
  var emergency = contacts.filter((c) => c.isEmergency).length;

  totalCountSpan.textContent = total;
  favoritesCountSpan.textContent = favorites;
  emergencyCountSpan.textContent = emergency;
  contactsCountText.textContent = total;
}

//=============== Sidebars Updates ===============
function updateSidebars() {
  var favContacts = contacts.filter((c) => c.isFavorite);
  var emergencyContacts = contacts.filter((c) => c.isEmergency);

  // ? Favorites Sidebar Update
  if (favContacts.length === 0) {
    favoritesSidebarList.innerHTML =
      '<div class="text-center text-muted py-3">No favorites yet</span></div>';
  } else {
    var favCartona = '<div class="d-flex flex-column gap-3">';
    favContacts.forEach((contact) => {
      var imgDisplay =
        contact.avatar && contact.avatar !== "" ? contact.avatar : null;

      if (imgDisplay) {
        favCartona += `
          <div class="sidebar-contact-item-fav d-flex align-items-center justify-content-between" id="fav-item-${contact.id}">
            <div class="d-flex align-items-center gap-3">
              <img src="${imgDisplay}" class="rounded-4 object-fit-cover sidebar-avatar-initial-fav" id="fav-img-${contact.id}" />
              <div class="text-start">
                <h6 class="mb-0 fw-bold text-dark text-capitalize fav-name" id="fav-name-${contact.id}">${contact.fullName}</h6>
                <span class="text-muted fav-phone" id="fav-phone-${contact.id}">${contact.phone}</span>
              </div>
            </div>
            <a href="tel:${contact.phone}" class="sidebar-call-fav d-flex align-items-center justify-content-center" id="fav-call-${contact.id}">
              <i class="fas fa-phone-alt small"></i>
            </a>
          </div>
        `;
      } else {
        favCartona += `
          <div class="sidebar-contact-item-fav d-flex align-items-center justify-content-between" id="fav-item-${contact.id}">
            <div class="d-flex align-items-center gap-3">
              <div class="rounded-4 d-flex align-items-center justify-content-center text-white fw-bold sidebar-avatar-initial-fav" id="fav-avatar-${contact.id}">${contact.fullName.charAt(0).toUpperCase()}</div>
              <div class="text-start">
                <h6 class="mb-0 fw-bold text-dark text-capitalize fav-name" id="fav-name-${contact.id}">${contact.fullName}</h6>
                <span class="text-muted fav-phone" id="fav-phone-${contact.id}">${contact.phone}</span>
              </div>
            </div>
            <a href="tel:${contact.phone}" class="sidebar-call-fav d-flex align-items-center justify-content-center" id="fav-call-${contact.id}">
              <i class="fas fa-phone-alt small"></i>
            </a>
          </div>
        `;
      }
    });
    favCartona += "</div>";
    favoritesSidebarList.innerHTML = favCartona;
  }

  // ? Emergency Sidebar Update
  if (emergencyContacts.length === 0) {
    emergencySidebarList.innerHTML =
      '<div class="text-center text-muted py-3">No emergency contacts</span></div>';
  } else {
    var emgCartona = '<div class="d-flex flex-column gap-3">';
    emergencyContacts.forEach((contact) => {
      var imgDisplay =
        contact.avatar && contact.avatar !== "" ? contact.avatar : null;

      if (imgDisplay) {
        emgCartona += `
          <div class="sidebar-contact-item-emg d-flex align-items-center justify-content-between" id="emg-item-${contact.id}">
            <div class="d-flex align-items-center gap-3">
              <img src="${imgDisplay}" class="rounded-4 object-fit-cover sidebar-avatar-initial-emg" id="emg-img-${contact.id}" />
              <div class="text-start">
                <h6 class="mb-0 fw-bold text-dark text-capitalize emg-name" id="emg-name-${contact.id}">${contact.fullName}</h6>
                <span class="text-muted emg-phone" id="emg-phone-${contact.id}">${contact.phone}</span>
              </div>
            </div>
            <a href="tel:${contact.phone}" class="sidebar-call-emg d-flex align-items-center justify-content-center" id="emg-call-${contact.id}">
              <i class="fas fa-phone-alt small"></i>
            </a>
          </div>
        `;
      } else {
        emgCartona += `
          <div class="sidebar-contact-item-emg d-flex align-items-center justify-content-between" id="emg-item-${contact.id}">
            <div class="d-flex align-items-center gap-3">
              <div class="rounded-4 d-flex align-items-center justify-content-center text-white fw-bold sidebar-avatar-initial-emg" id="emg-avatar-${contact.id}">${contact.fullName.charAt(0).toUpperCase()}</div>
              <div class="text-start">
                <h6 class="mb-0 fw-bold text-dark text-capitalize emg-name" id="emg-name-${contact.id}">${contact.fullName}</h6>
                <span class="text-muted emg-phone" id="emg-phone-${contact.id}">${contact.phone}</span>
              </div>
            </div>
            <a href="tel:${contact.phone}" class="sidebar-call-emg d-flex align-items-center justify-content-center" id="emg-call-${contact.id}">
              <i class="fas fa-phone-alt small"></i>
            </a>
          </div>
        `;
      }
    });
    emgCartona += "</div>";
    emergencySidebarList.innerHTML = emgCartona;
  }
}

//=============== Form Submit (Add / Update) ===============
contactForm.addEventListener("submit", function (e) {
  e.preventDefault();

  // ? Phone number must be entered
  var phone = phoneInput.value.trim();
  if (phone === "") {
    Swal.fire({
      title: "Missing Phone",
      text: "Please enter a phone number!",
      icon: "error",
      confirmButtonColor: "#5637f7",
      confirmButtonText: "OK",
    });
    phoneInput.classList.add("is-invalid");
    return;
  }

  if (!validateForm()) {
    return;
  }

  // ? check that the phoneNumber not duplicated
  var phone = phoneInput.value.trim();
  var excludeId = currentEditId;

  var duplicateContact = contacts.find(function (contact) {
    return contact.phone === phone && contact.id !== excludeId;
  });

  if (duplicateContact) {
    Swal.fire({
      title: "Duplicate Phone Number",
      text:
        "A contact with this phone number already exists: " +
        duplicateContact.fullName,
      icon: "error",
      confirmButtonColor: "#5637f7",
      confirmButtonText: "OK",
    });
    return;
  }

  var base64Img = avatarImage.src;
  if (avatarImage.style.display === "none") {
    base64Img = "";
  }

  if (currentEditId === null) {
    //? add new contact
    var newContact = createContactObject(base64Img);
    contacts.push(newContact);

    Swal.fire({
      title: "Added!",
      text: "Contact has been added successfully.",
      icon: "success",
      timer: 2000,
      showConfirmButton: false,
    });
  } else {
    // ? Update Existing Contact
    var index = contacts.findIndex((c) => c.id === currentEditId);
    if (index !== -1) {
      contacts[index].fullName = fullNameInput.value.trim();
      contacts[index].phone = phoneInput.value.trim();
      contacts[index].email = emailInput.value.trim();
      contacts[index].address = addressInput.value.trim();
      contacts[index].group = groupSelect.value;
      contacts[index].notes = notesInput.value.trim();
      contacts[index].isFavorite = isFavoriteCheckbox.checked;
      contacts[index].isEmergency = isEmergencyCheckbox.checked;
      contacts[index].avatar = base64Img;
    }

    Swal.fire({
      title: "Updated!",
      text: "Contact has been updated successfully.",
      icon: "success",
      timer: 2000,
      showConfirmButton: false,
    });
  }

  saveToLocalStorage();
  renderAllContacts();
  updateStats();
  updateSidebars();
  modal.hide();
});

//=============== Edit Contact ===============
window.editContact = function (id) {
  currentEditId = id;
  var contact = contacts.find((c) => c.id === id);
  if (!contact) return;

  modalTitle.textContent = "Edit Contact";
  saveContactBtn.innerHTML =
    '<i class="fa-solid fa-pen-to-square small"></i> Update Contact';

  fullNameInput.value = contact.fullName;
  phoneInput.value = contact.phone;
  emailInput.value = contact.email;
  addressInput.value = contact.address;
  groupSelect.value = contact.group ? contact.group : "Select a group";
  notesInput.value = contact.notes;
  isFavoriteCheckbox.checked = contact.isFavorite;
  isEmergencyCheckbox.checked = contact.isEmergency;

  if (contact.avatar && contact.avatar !== "") {
    avatarImage.src = contact.avatar;
    avatarImage.style.display = "block";
    defaultAvatarIcon.style.display = "none";
  } else {
    avatarImage.src = "";
    avatarImage.style.display = "none";
    defaultAvatarIcon.style.display = "block";
  }

  modal.show();
};

//=============== Delete Contact ===============
window.deleteContact = function (id) {
  Swal.fire({
    title: "Delete Contact?",
    text: "Are you sure you want to delete this contact? This action cannot be undone.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#DC2626",
    cancelButtonColor: "#6B7280",
    confirmButtonText: "Yes, delete it!",
  }).then((result) => {
    if (result.isConfirmed) {
      contacts = contacts.filter((c) => c.id !== id);

      saveToLocalStorage();
      renderAllContacts();
      updateStats();
      updateSidebars();

      Swal.fire({
        title: "Deleted!",
        text: "The contact has been deleted.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    }
  });
};

//=============== Toggle Favorite directly from card ===============
window.toggleFavorite = function (id) {
  var index = contacts.findIndex((c) => c.id === id);
  if (index !== -1) {
    contacts[index].isFavorite = !contacts[index].isFavorite;
    saveToLocalStorage();
    renderAllContacts();
    updateStats();
    updateSidebars();
  }
};

//=============== Toggle Emergency directly from card ===============
window.toggleEmergency = function (id) {
  var index = contacts.findIndex((c) => c.id === id);
  if (index !== -1) {
    contacts[index].isEmergency = !contacts[index].isEmergency;
    saveToLocalStorage();
    renderAllContacts();
    updateStats();
    updateSidebars();
  }
};

//=============== Search Mechanism ===============
searchInput.addEventListener("input", function (e) {
  var term = e.target.value.toLowerCase().trim();

  var filtered = contacts.filter(function (contact) {
    return (
      contact.fullName.toLowerCase().includes(term) ||
      contact.phone.includes(term) ||
      contact.email.toLowerCase().includes(term)
    );
  });

  renderAllContacts(filtered);
});

//=============== Initial App Load ===============
document.addEventListener("DOMContentLoaded", function () {
  loadFromLocalStorage();
});
