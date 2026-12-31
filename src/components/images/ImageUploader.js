import React from "react"
import {Upload} from "lucide-react"

import "../../styles/imageUploader.css"

const ImageUploader =({
  onChange,
  src
})=>
  <label htmlFor="photo-upload" className="image-uploader__upload">
    <div className="image-uploader__image-wrap image-uploader__image-wrap--upload">
      <img src={src} alt="Profile preview" />
      <span className="image-uploader__upload-overlay" aria-hidden="true">
        <Upload className="image-uploader__upload-icon" size={52} strokeWidth={1.5} />
      </span>
    </div>
    <input
      id="photo-upload"
      type="file"
      accept="image/*"
      aria-label="Choose profile image"
      onChange={onChange}
    />
  </label>


const Name =({
  onChange,
  value
})=>
  <div className="image-uploader__field">
    <label htmlFor="name">
      name:
    </label>
    <input 
      id="name" 
      type="text" 
      onChange={onChange} 
      maxLength="25"
      value={value} 
      placeholder="Alexa" 
      required/>
  </div>

  
const Status =({
  onChange,
  value
})=>
  <div className="image-uploader__field">
    <label htmlFor="status">
      status:
    </label>
    <input 
      id="status" 
      type="text" 
      onChange={onChange} 
      maxLength="35" 
      value={value} 
      placeholder="It's a nice day!" 
      required/>
  </div>


const Profile =({
  onSubmit,
  src,
  name,
  status,
})=>
  <div className="image-uploader__card">
    <form className="image-uploader__form" onSubmit={onSubmit}>
      <h1>Profile Card</h1>
      <label className="image-uploader__upload">
        <div className="image-uploader__image-wrap">
          <img src={src} alt="Profile" />
        </div>
      </label>
      <div className="image-uploader__name">{name}</div>
      <div className="image-uploader__status">{status}</div>
      <button className="image-uploader__button image-uploader__button--edit" type="submit">Edit Profile</button>
    </form>
  </div>
     
      
const Edit =({
  onSubmit,
  children,
})=>
  <div className="image-uploader__card">
    <form className="image-uploader__form" onSubmit={onSubmit}>
      <h1>Profile Card</h1>
        {children}
      <button className="image-uploader__button image-uploader__button--save" type="submit">Save</button>
    </form>
  </div>

class CardProfile extends React.Component {
  state = {
    file: '',
    imagePreviewUrl: 'https://github.com/OlgaKoplik/CodePen/blob/master/profile.jpg?raw=true',
    name:'',
    status:'',
    active: 'edit'
  }

  photoUpload = e =>{
    e.preventDefault();
    const reader = new FileReader();
    const file = e.target.files[0];
    if (!file) {
      return
    }
    reader.onloadend = () => {
      this.setState({
        file: file,
        imagePreviewUrl: reader.result
      });
    }
    reader.readAsDataURL(file);
  }
  editName = e =>{
    const name = e.target.value;
    this.setState({
      name,
    });
  }
  
  editStatus = e => {
    const status = e.target.value;
    this.setState({
      status,
    });
  }
  
  handleSubmit= e =>{
    e.preventDefault();
    let activeP = this.state.active === 'edit' ? 'profile' : 'edit';
    this.setState({
      active: activeP,
    })
  }
  
  render() {
    const {imagePreviewUrl, 
           name, 
           status, 
           active} = this.state;
    return (
      <div className="image-uploader">
        <h1>Image Uploader</h1>
        {(active === 'edit')?(
          <Edit onSubmit={this.handleSubmit}>
            <ImageUploader onChange={this.photoUpload} src={imagePreviewUrl}/>
            <Name onChange={this.editName} value={name}/>
            <Status onChange={this.editStatus} value={status}/>
          </Edit>
        ):(
          <Profile 
            onSubmit={this.handleSubmit} 
            src={imagePreviewUrl} 
            name={name} 
            status={status}/>)}
        
      </div>
    )
  }
} 

export default ImageUploader